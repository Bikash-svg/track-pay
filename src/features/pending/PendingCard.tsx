import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import { Screen, Text, Button, Field, Chip, Card, FolderCard, copy } from '../../ui';
import { useTheme } from '../../ui/useTheme';
import { borderWidth, iconSize, layout, radii, spacing, typeScale } from '../../ui/theme';
import { ArrowLeft } from 'lucide-react-native';
import { useDialog } from '../../ui/DialogProvider';
import { PaymentFormDialog } from '../../ui/PaymentFormDialog';
import { loadAll, removeOne, markVerified, type PendingItem } from '../../data/pendingItems';
import { loadLendings, addLending, deleteLending, updateLending, type LendingRecord } from '../../data/lending';
import { usePayments, type Payment } from '../../data/payments';
import { getLockScreenDetails } from '../../data/settings';
import { postReceiptNotification } from '../../notifications/receipt';
import { badgeLabel } from './badgeLabel';
import { scanOne } from './scanEngine';
import { validateAmount, validatePayee, validatePaidAt, CATEGORIES, type PaymentCategory } from '../../domain/paymentForm';

export type PendingCardProps = { id?: string };

const formatDateForInput = (date: Date | null): string => {
  if (!date) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}`;
};

const parseDateFromInput = (input: string): Date => {
  const now = new Date();
  const match = input.match(/^(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{2}):(\d{2}))?$/);
  if (!match) return now;
  const [, yearStr, monthStr, dayStr, hourStr, minuteStr] = match;
  return new Date(
    parseInt(yearStr, 10),
    parseInt(monthStr, 10) - 1,
    parseInt(dayStr, 10),
    hourStr ? parseInt(hourStr, 10) : 0,
    minuteStr ? parseInt(minuteStr, 10) : 0,
  );
};

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export function PendingCard({ id: idProp }: PendingCardProps = {}) {
  const params = useLocalSearchParams<{ id?: string }>();
  const startId = idProp ?? params.id;
  const { tokens } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const { addPayment, updatePayment, deletePayment, payments } = usePayments();
  const { open, close } = useDialog();
  const [allItems, setAllItems] = useState<PendingItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [manualEntry, setManualEntry] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const [amount, setAmount] = useState('');
  const [payee, setPayee] = useState('');
  const [dateInput, setDateInput] = useState('');
  const [category, setCategory] = useState<PaymentCategory | 'Lending'>('Other');
  const [amountError, setAmountError] = useState('');
  const [dateError, setDateError] = useState('');
  const [payeeError, setPayeeError] = useState('');
  const [previousBorrowers, setPreviousBorrowers] = useState<string[]>([]);
  const [lendings, setLendings] = useState<LendingRecord[]>([]);

  const currentItem = allItems[currentIndex] ?? null;
  const verifiedPayment = currentItem?.paymentId
    ? payments.find((p) => p.id === currentItem.paymentId)
    : undefined;
  const verifiedLending = currentItem?.paymentId
    ? lendings.find((l) => l.id === currentItem.paymentId)
    : undefined;

  const reload = useCallback(() => {
    let cancelled = false;
    void loadAll()
      .then((rows) => {
        if (cancelled) return;
        setAllItems(rows);
        if (startId) {
          const idx = rows.findIndex((r) => r.id === startId);
          if (idx >= 0) setCurrentIndex(idx);
        }
        if (rows.length === 0 && !cancelled) {
          // No items left — go back
          setTimeout(() => goBack(), 0);
        }
      })
      .catch(() => {
        if (!cancelled) setAllItems([]);
      });
    void loadLendings()
      .then((rows) => {
        if (cancelled) return;
        setLendings(rows);
      })
      .catch(() => {
        if (!cancelled) setLendings([]);
      });
    return () => {
      cancelled = true;
    };
  }, [startId]);

  useFocusEffect(reload);

  // Reset form state when currentItem changes or manual entry toggles
  useEffect(() => {
    if (!currentItem) return;
    if (manualEntry) {
      setAmount('');
      setPayee('');
      setDateInput('');
      setCategory('Other');
    } else if (currentItem.status === 'scanned' && currentItem.scanResult) {
      setAmount(String(currentItem.scanResult.amountPaise / 100));
      setPayee(currentItem.scanResult.payeeName ?? '');
      setDateInput(formatDateForInput(currentItem.scanResult.paidAt ? new Date(currentItem.scanResult.paidAt) : null));
      setCategory('Other');
    } else {
      setAmount('');
      setPayee('');
      setDateInput('');
      setCategory('Other');
    }
    setAmountError('');
    setDateError('');
    setPayeeError('');
    setPreviousBorrowers([]);
  }, [currentItem?.id, manualEntry]);

  // In Lending mode, offer the people this user has lent to before. Loaded
  // only while the Lending chip is selected; cleared when the mode or item
  // changes. Loading is best-effort: a storage error just shows no names.
  useEffect(() => {
    if (category !== 'Lending') {
      setPreviousBorrowers([]);
      return;
    }
    let cancelled = false;
    void loadLendings()
      .then((rows) => {
        if (cancelled) return;
        const names: string[] = [];
        for (const row of rows) {
          const name = row.borrowerName.trim();
          if (name !== '' && !names.includes(name)) names.push(name);
        }
        setPreviousBorrowers(names);
      })
      .catch(() => {
        if (!cancelled) setPreviousBorrowers([]);
      });
    return () => {
      cancelled = true;
    };
  }, [category, currentItem?.id]);

  const handleScan = async () => {
    if (!currentItem) return;
    setScanning(true);
    setRetryCount((c) => c + 1);
    try {
      await scanOne(currentItem.id);
      setRetryCount(0);
      await reload();
    } finally {
      setScanning(false);
    }
  };

  const handleEnterManually = () => {
    setManualEntry(true);
    setAmount('');
    setPayee('');
    setDateInput('');
    setCategory('Other');
  };

  const handleDiscard = () => {
    if (!currentItem) return;
    Alert.alert(
      copy.pending.deleteReceiptConfirm,
      'This cannot be undone.',
      [
        { text: copy.pending.deleteReceiptCancel, style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await removeOne(currentItem.id);
            if (allItems.length <= 1) {
              goBack();
            } else {
              setCurrentIndex(Math.max(0, currentIndex - 1));
              await reload();
            }
          },
        },
      ]
    );
  };

  const handleVerify = async () => {
    if (!currentItem) return;
    const amtResult = validateAmount(amount);
    if (!amtResult.ok) {
      setAmountError(amtResult.errors[0].message);
      return;
    }

    // Lending is a Verify form mode, not a payment category: it stores a
    // lending record only, so no payment row and no receipt notification.
    if (category === 'Lending') {
      if (payee.trim() === '') {
        setPayeeError('To whom is required');
        return;
      }
      const payeeResult = validatePayee(payee);
      setVerifying(true);
      try {
        // When the money was lent: the Date field if the user gave one,
        // otherwise the scan's paidAt, otherwise now.
        const lentAt = dateInput.trim()
          ? parseDateFromInput(dateInput).getTime()
          : currentItem.scanResult?.paidAt
            ? new Date(currentItem.scanResult.paidAt).getTime()
            : Date.now();
        const lendingRecord = await addLending({
          borrowerName: payeeResult.ok ? payeeResult.value : 'Unknown',
          amountPaise: amtResult.value,
          lentAt,
          note: null,
        });
        await markVerified(currentItem.id, lendingRecord.id);
        setManualEntry(false);
        await reload();
      } catch {
        // fallthrough — state already reset below
      } finally {
        setVerifying(false);
      }
      return;
    }

    const date = parseDateFromInput(dateInput);
    const dateResult = validatePaidAt(date, new Date());
    if (!dateResult.ok) {
      setDateError(dateResult.errors[0].message);
      return;
    }
    const payeeResult = validatePayee(payee);
    setVerifying(true);
    try {
      const input = {
        amountPaise: amtResult.value,
        payeeName: payeeResult.ok ? payeeResult.value : 'Unknown',
        label: null,
        category,
        createdAt: dateResult.value,
        paidAt: currentItem.scanResult?.paidAt ? new Date(currentItem.scanResult.paidAt) : null,
        source: (manualEntry ? 'manual' : 'receipt') as 'manual' | 'receipt',
        reviewed: true,
      };
      const payment = await addPayment(input);
      await markVerified(currentItem.id, payment.id);
      setManualEntry(false);
      await reload();

      // The receipt notification is optional: a denied permission or a
      // display error must never undo a saved payment.
      try {
        const showDetails = await getLockScreenDetails();
        await postReceiptNotification(payment.id, payment.payeeName, payment.amountPaise, showDetails);
      } catch {
        // Silent: notifications are not required for the payment to exist.
      }
    } catch {
      // fallthrough — state already reset below
    } finally {
      setVerifying(false);
    }
  };

  const handleEdit = () => {
    if (verifiedLending && !verifiedPayment) {
      // Editing a lending record
      open({
        title: 'Edit Payment',
        children: (
          <PaymentFormDialog
            mode="edit"
            initial={{
              id: verifiedLending.id,
              amountPaise: verifiedLending.amountPaise,
              payeeName: verifiedLending.borrowerName,
              category: 'Lending',
              createdAt: new Date(verifiedLending.lentAt),
              reviewed: true,
            } as unknown as Payment
          }
          onSaved={async (input) => {
            await updateLending(verifiedLending.id, {
              borrowerName: input.payeeName,
              amountPaise: input.amountPaise,
              lentAt: input.createdAt.getTime(),
              note: input.label ?? null,
            });
            close();
            await reload();
          }}
          onCancel={close}
          onDelete={handleRemove}
        />
      ),
    });
    return;
    }
    if (!verifiedPayment) return;
    open({
      title: 'Edit Payment',
      children: (
        <PaymentFormDialog
          mode="edit"
          initial={verifiedPayment}
          onSaved={async (input) => {
            await updatePayment(verifiedPayment.id, input);
            close();
          }}
          onCancel={close}
          onDelete={handleRemove}
        />
      ),
    });
  };

  const handleRemove = () => {
    const isLending = !!verifiedLending && !verifiedPayment;
    if (isLending && !verifiedLending) return;
    if (!isLending && (!verifiedPayment || !currentItem)) return;
    Alert.alert(
      isLending
        ? `Delete lending to ${verifiedLending!.borrowerName}?`
        : copy.pending.deletePaymentConfirm(verifiedPayment!.payeeName),
      undefined,
      [
        { text: copy.pending.deleteReceiptCancel, style: 'cancel' },
        {
          text: copy.delete,
          style: 'destructive',
          onPress: async () => {
            if (isLending) {
              await deleteLending(verifiedLending!.id);
            } else {
              await deletePayment(verifiedPayment!.id);
            }
            close();
            await removeOne(currentItem.id);
            goBack();
          },
        },
      ],
    );
  };

  const renderCardContent = (item: PendingItem) => (
    <View style={{ padding: spacing.lg, gap: spacing.md, backgroundColor: tokens.canvas }}>
      <View
        testID="pending-card-header"
        style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}
      >
        <Button
          variant="secondary"
          onPress={goBack}
          icon={<ArrowLeft size={iconSize.lg} color={tokens.text} />}
          style={{ minHeight: layout.minTarget }}
        >
          {copy.pending.back}
        </Button>
        <View
          style={{
            minHeight: layout.minTarget,
            paddingHorizontal: spacing.md,
            justifyContent: 'center',
            borderRadius: radii.full,
            borderWidth: borderWidth.thick,
            borderColor: tokens.border,
            backgroundColor: tokens.surfaceLow,
          }}
        >
          <Text style={{ fontFamily: tokens.fontNumeric, fontSize: typeScale.monoSm.fontSize, lineHeight: typeScale.monoSm.lineHeight }}>
            {copy.pending.pager(allItems.findIndex((i) => i.id === item.id) + 1, allItems.length)}
          </Text>
        </View>
        <Button variant="danger" onPress={handleDiscard} style={{ minHeight: layout.minTarget }}>
          {copy.pending.discard}
        </Button>
      </View>
      <Card style={{ padding: spacing.sm }}>
        <Image
          source={{ uri: item.imagePath }}
          style={{
            width: '100%',
            aspectRatio: 3 / 4,
            borderRadius: radii.sm,
            resizeMode: 'contain',
            backgroundColor: tokens.surfaceLow,
          }}
        />
      </Card>
      <Text>{badgeLabel(item.status)}</Text>

      {item.status === 'unscanned' && (
        <View>
          <Button disabled={scanning} onPress={handleScan}>
            {scanning ? copy.pending.startScanning : copy.pending.scan}
          </Button>
          {retryCount >= 3 && (
            <Button onPress={handleEnterManually}>{copy.pending.enterManually}</Button>
          )}
        </View>
      )}

      {item.status === 'scanning' && (
        <View>
          <Text>{copy.pending.badge.scanning}</Text>
        </View>
      )}

      {item.status === 'error' && (
        <View>
          <Text>{item.error}</Text>
          {__DEV__ && item.scanResult?.rawLines && (
            <Text style={{ fontFamily: tokens.fontNumeric, fontSize: typeScale.monoSm.fontSize, lineHeight: typeScale.monoSm.lineHeight }}>
              {item.scanResult.rawLines.join('\n')}
            </Text>
          )}
          <Button disabled={scanning} onPress={handleScan}>
            {copy.pending.scanAgain}
          </Button>
          {retryCount >= 3 && (
            <Button onPress={handleEnterManually}>{copy.pending.enterManually}</Button>
          )}
        </View>
      )}

      {item.status === 'scanned' && item.scanResult && (
        <Card>
          <View style={{ gap: spacing.sm }}>
          {item.scanResult.duplicateOfPaymentId && (
            <Text>{copy.pending.duplicateWarning}</Text>
          )}
          <Field
            label="Amount"
            value={amount}
            onChangeText={(v: string) => {
              setAmount(v);
              setAmountError('');
            }}
          />
          {amountError ? <Text>{amountError}</Text> : null}
          <Field
            label={category === 'Lending' ? copy.toWhom : 'Payee'}
            value={payee}
            onChangeText={(v: string) => {
              setPayee(v);
              setPayeeError('');
            }}
            error={payeeError}
          />
          {category === 'Lending' && previousBorrowers.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              {previousBorrowers.map((name) => (
                <Chip
                  key={name}
                  onPress={() => {
                    setPayee(name);
                    setPayeeError('');
                  }}
                >
                  {name}
                </Chip>
              ))}
            </View>
          )}
          <Field
            label="Date"
            value={dateInput}
            onChangeText={(v: string) => {
              setDateInput(v);
              setDateError('');
            }}
          />
          {dateError ? <Text>{dateError}</Text> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {CATEGORIES.map((c) => (
              <Chip
                key={c}
                selected={category === c}
                selectedColor={c === 'Lending' ? tokens.accentPink : tokens.primary}
                onPress={() => setCategory(c as PaymentCategory)}
              >
                {c}
              </Chip>
            ))}
          </View>
          <Button disabled={verifying} onPress={handleVerify} style={{ minHeight: layout.minTarget }}>
            {copy.pending.verify}
          </Button>
          </View>
        </Card>
      )}

      {item.status === 'verified' && verifiedPayment && (
        <FolderCard tabColor={tokens.primary}>
          <View style={{ gap: spacing.sm }}>
            <Text style={{ fontFamily: tokens.fontHeading, fontSize: typeScale.titleMd.fontSize, lineHeight: typeScale.titleMd.lineHeight }}>
              {badgeLabel(item.status)}
            </Text>
            <Button onPress={handleEdit} style={{ minHeight: layout.minTarget }}>{copy.pending.editPayment}</Button>
            <Button variant="danger" onPress={handleRemove} style={{ minHeight: layout.minTarget }}>{copy.pending.removePayment}</Button>
          </View>
        </FolderCard>
      )}

      {item.status === 'verified' && verifiedLending && !verifiedPayment && (
        <FolderCard tabColor={tokens.accentPink}>
          <View style={{ gap: spacing.sm }}>
            <Text style={{ fontFamily: tokens.fontHeading, fontSize: typeScale.titleMd.fontSize, lineHeight: typeScale.titleMd.lineHeight }}>
              {badgeLabel(item.status)}
            </Text>
            <Button onPress={handleEdit} style={{ minHeight: layout.minTarget }}>{copy.pending.editPayment}</Button>
            <Button variant="danger" onPress={handleRemove} style={{ minHeight: layout.minTarget }}>{copy.pending.removePayment}</Button>
          </View>
        </FolderCard>
      )}
    </View>
  );

  if (allItems.length === 0) {
    return (
      <Screen>
        <Text>{copy.pending.notFound}</Text>
        <Button onPress={goBack}>{copy.pending.back}</Button>
      </Screen>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: tokens.canvas }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1, backgroundColor: tokens.canvas }}
        keyboardVerticalOffset={0}
      >
        <FlatList
          data={allItems}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          style={{ flex: 1, backgroundColor: tokens.canvas }}
          keyExtractor={(item) => item.id}
          initialScrollIndex={currentIndex}
          getItemLayout={(_, index) => ({ length: screenWidth, offset: screenWidth * index, index })}
          onMomentumScrollEnd={(e) => {
            const newIndex = Math.round(e.nativeEvent.contentOffset.x / screenWidth);
            setCurrentIndex(newIndex);
          }}
          renderItem={({ item }) => (
            <ScrollView
              style={{ width: screenWidth, backgroundColor: tokens.canvas }}
              contentContainerStyle={{ paddingTop: insets.top, flexGrow: 1, backgroundColor: tokens.canvas }}
              keyboardShouldPersistTaps="handled"
            >
              {renderCardContent(item)}
            </ScrollView>
          )}
          contentContainerStyle={{ backgroundColor: tokens.canvas }}
        />
      </KeyboardAvoidingView>
    </View>
  );
}

export default PendingCard;
