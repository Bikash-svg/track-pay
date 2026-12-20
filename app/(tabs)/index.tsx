import React, { useCallback, useEffect, useState } from 'react';
import { Alert, View, ToastAndroid } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Camera, Pencil, ReceiptText } from 'lucide-react-native';
import { Button } from '../../src/ui/Button';
import { Field } from '../../src/ui/Field';
import { FolderCard } from '../../src/ui/FolderCard';
import { Screen } from '../../src/ui/Screen';
import { Text } from '../../src/ui/Text';
import { SpendCard } from '../../src/ui/SpendCard';
import { useDialog } from '../../src/ui/DialogProvider';
import { usePendingCount } from '../../src/ui/PendingCountProvider';
import { useTheme } from '../../src/ui/useTheme';
import { router, useFocusEffect } from 'expo-router';
import { copy } from '../../src/ui/copy';
import { computeMonthStats } from '../../src/domain/monthStats';
import { paceSummary } from '../../src/domain/paceSummary';
import { categoryTotals } from '../../src/domain/analytics';
import { formatMoney } from '../../src/ui/Money';
import { dateLabel } from '../../src/domain/dateLabel';
import { PayRow } from '../../src/ui/PayRow';
import { usePayments, type Payment } from '../../src/data/payments';
import { PaymentFormDialog } from '../../src/ui/PaymentFormDialog';
import { getProfile, getLimit } from '../../src/data/settings';
import { greeting } from '../../src/domain/greeting';
import { PendingPod } from '../../src/features/pending/PendingPod';
import { LendingPod } from '../../src/features/lending/LendingPod';
import { ingest } from '../../src/data/pendingItems';
import { updateLending, deleteLending } from '../../src/data/lending';
import {
  borderWidth,
  iconSize,
  radii,
  spacing,
  typeScale,
} from '../../src/ui/theme';

const DEV_PRESETS = [
  { label: 'Default (0 / null)', spent: 0, limit: null },
  { label: 'A9 example (₹3,630 / ₹15,000)', spent: 363000, limit: 1500000 },
  { label: '80% (₹12,000 / ₹15,000)', spent: 1200000, limit: 1500000 },
  { label: 'Over (₹15,150 / ₹15,000)', spent: 1515000, limit: 1500000 },
  { label: 'No limit (₹3,630 / null)', spent: 363000, limit: null },
] as const;

const DEV_PAYMENT_PRESETS = [
  { label: '0 payments', count: 0 },
  { label: '2 payments', count: 2 },
  { label: '4 payments', count: 4 },
  { label: '6 payments', count: 6 },
] as const;

const DEV_SAMPLE_PAYMENTS = [
  { avatarLetter: 'C', name: 'Cafe Mocha', amountPaise: 6000, category: 'Food', status: 'Done' as const, daysAgo: 0 },
  { avatarLetter: 'B', name: 'Bikash Murmu', amountPaise: 4000, category: 'Other', status: 'Pending' as const, daysAgo: 1 },
  { avatarLetter: 'T', name: 'Tea Stall', amountPaise: 2000, category: 'Food', status: 'Done' as const, daysAgo: 3 },
  { avatarLetter: 'A', name: 'Auto Rickshaw', amountPaise: 8000, category: 'Transport', status: 'Done' as const, daysAgo: 10 },
  { avatarLetter: 'N', name: 'Navi Kiosk', amountPaise: 15000, category: 'Shopping', status: 'Failed' as const, daysAgo: 40 },
  { avatarLetter: 'F', name: 'Friend', amountPaise: 50000, category: 'Other', status: 'Done' as const, daysAgo: 400 },
];

function GlanceTile({ label, value }: { label: string; value: string }) {
  const { tokens } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: tokens.surfaceLow,
        borderColor: tokens.border,
        borderWidth: borderWidth.thick,
        borderRadius: radii.sm,
        padding: spacing.sm,
        gap: 2,
        maxWidth: '100%',
      }}
    >
      <Text
        variant="muted"
        style={{
          fontFamily: tokens.fontHeading,
          fontSize: typeScale.labelSm.fontSize,
          lineHeight: typeScale.labelSm.lineHeight,
          flexShrink: 1,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          fontFamily: tokens.fontNumeric,
          fontSize: typeScale.monoMd.fontSize,
          lineHeight: typeScale.monoMd.lineHeight,
          flexShrink: 1,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

export default function HomeScreen() {
  const { tokens } = useTheme();
  const [firstName, setFirstName] = useState<string | null>(null);
  const [limit, setLimit] = useState<number | null>(null);
  const [devSpent, setDevSpent] = useState(0);
  const [devLimit, setDevLimit] = useState<number | null>(null);
  const { pendingCount, setPendingCount } = usePendingCount();
  const [devPaymentCount, setDevPaymentCount] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const { payments, updatePayment, deletePayment } = usePayments();
  const { open, close } = useDialog();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const spent = payments
    .filter(
      (payment) =>
        payment.status === 'success' &&
        payment.direction !== 'received' &&
        new Date(payment.createdAt) >= monthStart,
    )
    .reduce((sum, payment) => sum + payment.amountPaise, 0);
  const stats = computeMonthStats({ spent, limit, now });
  const pace = paceSummary(payments, limit, now);
  const versus = pace.versusLastMonth;
  const month = now.toLocaleString('en-IN', { month: 'long' });
  const monthLabel = copy.monthYear(month, now.getFullYear());
  const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    .toLocaleString('en-IN', { month: 'short' });
  const categoryMap = categoryTotals(payments, now.getFullYear(), now.getMonth());
  const topCategoryEntry = (Object.entries(categoryMap) as [string, number][])
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  const topCategory = topCategoryEntry && topCategoryEntry[1] > 0 ? topCategoryEntry[0] : '—';
  const versusValue =
    versus.percentChange === null
      ? '—'
      : `${versus.diff > 0 ? '+' : ''}${versus.percentChange}%`;

  useEffect(() => {
    let mounted = true;
    void getProfile().then((profile) => {
      if (mounted) setFirstName(profile.firstName);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Step 7.3b: re-read the saved limit whenever Home regains focus, because
  // tab screens stay mounted after Settings saves a new limit.
  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      void getLimit().then((val) => {
        if (mounted) setLimit(val);
      });
      return () => {
        mounted = false;
      };
    }, []),
  );

  const recentPayments = payments.slice(0, 5);
  const showRealPayments = recentPayments.length > 0;

  // A 6.5: the Delete button in an edit dialog asks before removing exactly
  // that record. Lending rows are stored separately, so they use deleteLending.
  const confirmDelete = (p: Payment) => {
    Alert.alert(
      copy.pending.deletePaymentConfirm(p.payeeName),
      undefined,
      [
        { text: copy.cancel, style: 'cancel' },
        {
          text: copy.delete,
          style: 'destructive',
          onPress: async () => {
            // Legacy lending-shaped rows can carry this category even though
            // the current PaymentCategory union no longer includes it.
            if ((p.category as string) === 'Lending') await deleteLending(p.id);
            else await deletePayment(p.id);
            close();
          },
        },
      ],
    );
  };

  const handleAddFromGallery = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'image/*',
        multiple: true,
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      for (const file of result.assets) {
        await ingest(file.uri, file.name);
      }
      setRefreshKey((k) => k + 1);
    } catch (e) {
      ToastAndroid.show('Failed to pick images', ToastAndroid.SHORT);
    }
  };

  return (
    <Screen padTop={false}>
      <View style={{ gap: spacing.lg }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm }}>
          <Text
            style={{
              flex: 1,
              fontFamily: tokens.fontDisplay,
              fontSize: typeScale.displayLgMobile.fontSize,
              lineHeight: typeScale.displayLgMobile.lineHeight,
              letterSpacing: typeScale.displayLgMobile.letterSpacing,
            }}
          >
            {greeting(now, firstName)}
          </Text>
          <View
            style={{
              backgroundColor: tokens.card,
              borderColor: tokens.border,
              borderWidth: borderWidth.thick,
              borderRadius: radii.full,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.xs,
            }}
          >
            <Text
              style={{
                fontFamily: tokens.fontHeading,
                fontSize: typeScale.labelSm.fontSize,
                lineHeight: typeScale.labelSm.lineHeight,
              }}
            >
              {monthLabel}
            </Text>
          </View>
        </View>

        <SpendCard stats={stats} month={month} />

        <View testID="analytics-glance" style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm }}>
            <Text
              style={{
                fontFamily: tokens.fontHeading,
                fontSize: typeScale.titleMd.fontSize,
                lineHeight: typeScale.titleMd.lineHeight,
                flexShrink: 1,
              }}
            >
              {copy.analyticsGlance}
            </Text>
            <View testID="analytics-glance-link">
              <Button
                variant="text"
                onPress={() => router.push('/analytics')}
                accessibilityLabel="Analytics"
              >
                {copy.analyticsLink}
              </Button>
            </View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            <GlanceTile label={copy.dailyAvg} value={formatMoney(pace.dailyAverage)} />
            <GlanceTile label={copy.topCat} value={topCategory} />
            <GlanceTile label={copy.vsPrevMonth(prevMonth)} value={versusValue} />
          </View>
        </View>

        <PendingPod key={refreshKey} />

        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
            <Button
              variant="primary"
              onPress={handleAddFromGallery}
              accessibilityLabel={copy.addFromScreenshot}
              icon={<Camera size={iconSize.md} color={tokens.onPrimary} />}
              style={{ flex: 1, minHeight: 48 }}
            >
              {copy.addFromScreenshot}
            </Button>
            <Button
              variant="secondary"
              onPress={() => router.push('/add-payment')}
              accessibilityLabel={copy.addManually}
              icon={<Pencil size={iconSize.md} color={tokens.text} />}
              style={{ flex: 1, minHeight: 48 }}
            >
              {copy.addManually}
            </Button>
          </View>
          <Text variant="muted">{copy.shareHint}</Text>
        </View>

        <LendingPod />

        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm }}>
            <Text
              style={{
                fontFamily: tokens.fontHeading,
                fontSize: typeScale.titleMd.fontSize,
                lineHeight: typeScale.titleMd.lineHeight,
                flexShrink: 1,
              }}
            >
              {copy.recentPayments}
            </Text>
            <Button
              variant="text"
              onPress={() => router.push('/history')}
              accessibilityLabel={copy.history}
            >
              {copy.recentPaymentsLink}
            </Button>
          </View>
          {showRealPayments ? (
            recentPayments.map((p) => (
              <PayRow
                key={p.id}
                avatarLetter={(p.payeeName || 'F')[0].toUpperCase()}
                name={p.label ?? p.payeeName}
                amountPaise={p.amountPaise}
                category={p.category}
                direction={p.direction}
                status={
                  p.status === 'success'
                    ? 'Done'
                    : p.status === 'failed'
                      ? 'Failed'
                      : 'Pending'
                }
                date={dateLabel(new Date(p.paidAt ?? p.createdAt), now)}
                notVerified={!p.reviewed}
                accessibilityLabel={`${p.payeeName}, ${p.category}`}
                onPress={
                  () => open({
                    title: 'Edit Payment',
                    children: (
                      <PaymentFormDialog
                        mode="edit"
                        initial={p}
                        onSaved={async (input) => { await updatePayment(p.id, input); close(); }}
                        onLendingSaved={async (input) => {
                          await updateLending(p.id, {
                            borrowerName: input.borrowerName,
                            amountPaise: input.amountPaise,
                            lentAt: input.lentAt ?? Date.now(),
                            note: input.note ?? null,
                          });
                          close();
                        }}
                        onCancel={close}
                        onDelete={() => confirmDelete(p)}
                      />
                    ),
                  })
                }
              />
            ))
          ) : devPaymentCount === 0 ? (
            <FolderCard tabColor={tokens.accentCyan}>
              <View style={{ alignItems: 'center', gap: spacing.sm }}>
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    backgroundColor: tokens.surfaceLow,
                    borderColor: tokens.border,
                    borderWidth: borderWidth.thick,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ReceiptText size={iconSize.xl} color={tokens.textMuted} />
                </View>
                <Text variant="muted" style={{ textAlign: 'center' }}>
                  {copy.noPayments}
                </Text>
              </View>
            </FolderCard>
          ) : (
            DEV_SAMPLE_PAYMENTS.slice(0, Math.min(devPaymentCount, 5)).map((p, i) => {
              const rowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - p.daysAgo);
              return (
                <PayRow
                  key={i}
                  avatarLetter={p.avatarLetter}
                  name={p.name}
                  amountPaise={p.amountPaise}
                  category={p.category}
                  status={p.status}
                  date={dateLabel(rowDate, now)}
                  accessibilityLabel={`${p.name}, ${p.category}`}
                  onPress={
                    // Done-when "tapping a row opens Edit" is Step 4.8's; dev-gated
                    // no-op today, no onPress in a release build.
                    __DEV__
                      ? () => {
                          console.warn('[3.5 dev] Row tap — Edit ships in Phase 4.8');
                        }
                      : undefined
                  }
                />
              );
            })
          )}
        </View>

        {__DEV__ && (
          <DevSection
            spent={devSpent}
            limit={devLimit}
            onSetSpent={setDevSpent}
            onSetLimit={setDevLimit}
            pendingCount={pendingCount}
            onSetPendingCount={setPendingCount}
            devPaymentCount={devPaymentCount}
            onSetDevPaymentCount={setDevPaymentCount}
          />
        )}
      </View>
    </Screen>
  );
}

function DevSection({
  spent,
  limit,
  pendingCount,
  devPaymentCount,
  onSetDevPaymentCount,
  onSetSpent,
  onSetLimit,
  onSetPendingCount,
}: {
  spent: number;
  limit: number | null;
  pendingCount: number;
  devPaymentCount: number;
  onSetDevPaymentCount: (n: number) => void;
  onSetSpent: (n: number) => void;
  onSetLimit: (n: number | null) => void;
  onSetPendingCount: (n: number) => void;
}) {
  const { open, close } = useDialog();
  const { theme, effectiveTheme, setTheme } = useTheme();

  return (
    <>
      <Text variant="muted">Dev: spent {spent} · limit {limit ?? 'null'}</Text>
      <Text variant="muted">Pending (dev): {pendingCount}</Text>
      <Text variant="muted">Payments (dev): {devPaymentCount}</Text>
      <Button
        accessibilityLabel="Add payment (dev)"
        onPress={() => router.push('/add-payment')}
      >
        Add payment (dev)
      </Button>
      {DEV_PAYMENT_PRESETS.map((preset) => (
        <Button
          key={preset.label}
          variant={devPaymentCount === preset.count ? 'primary' : 'secondary'}
          accessibilityLabel={`Set dev payment count to ${preset.count}`}
          onPress={() => onSetDevPaymentCount(preset.count)}
        >
          {preset.label}
        </Button>
      ))}
      <Button
        variant={pendingCount === 0 ? 'primary' : 'secondary'}
        accessibilityLabel="Set dev pending count to 0"
        onPress={() => onSetPendingCount(0)}
      >
        0 pending
      </Button>
      <Button
        variant={pendingCount === 1 ? 'primary' : 'secondary'}
        accessibilityLabel="Set dev pending count to 1"
        onPress={() => onSetPendingCount(1)}
      >
        1 pending
      </Button>
      <Button
        variant={pendingCount === 3 ? 'primary' : 'secondary'}
        accessibilityLabel="Set dev pending count to 3"
        onPress={() => onSetPendingCount(3)}
      >
        3 pending
      </Button>
      {DEV_PRESETS.map((preset) => (
        <Button
          key={preset.label}
          variant={spent === preset.spent && limit === preset.limit ? 'primary' : 'secondary'}
          accessibilityLabel={`Set dev state: ${preset.label}`}
          onPress={() => { onSetSpent(preset.spent); onSetLimit(preset.limit); }}
        >
          {preset.label}
        </Button>
      ))}
      <Text variant="muted">Theme (dev): {theme} · effective {effectiveTheme}</Text>
      <Button
        variant={theme === 'dark' ? 'primary' : 'secondary'}
        accessibilityLabel="Set theme to dark (dev)"
        onPress={() => setTheme('dark')}
      >
        Dark
      </Button>
      <Button
        variant={theme === 'light' ? 'primary' : 'secondary'}
        accessibilityLabel="Set theme to light (dev)"
        onPress={() => setTheme('light')}
      >
        Light
      </Button>
      <Button
        variant={theme === 'auto' ? 'primary' : 'secondary'}
        accessibilityLabel="Set theme to auto (dev)"
        onPress={() => setTheme('auto')}
      >
        Auto
      </Button>
      <Button
        accessibilityLabel="Show dialog (dev)"
        onPress={() =>
          open({
            title: 'Dialog (dev)',
            subtitle: 'Centred on small and large phones with the keyboard open.',
            children: <DevTextField />,
            primaryAction: <Button variant="primary" onPress={close}>OK</Button>,
          })
        }
      >
        Show dialog (dev)
      </Button>
    </>
  );
}

function DevTextField() {
  const [text, setText] = useState('');
  return (
    <Field
      label="Type here (dev)"
      value={text}
      onChangeText={setText}
      accessibilityLabel="Dev text field"
    />
  );
}
