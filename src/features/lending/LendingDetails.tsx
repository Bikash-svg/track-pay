// Lending details page (Phase 8A.4, moved from the Analytics section). A plain
// Card listing the total still owed and one expandable row per borrower.
// Expanding a row shows each individual loan with its date, amount and pending,
// plus Repay / Edit / Delete actions for that loan. Lending is separate from
// payment totals: this page only reads src/data/lending.ts and never changes
// spend, analytics, limits or notifications.
//
// Owner-approved exception to the Track B design boundary: a functional
// lending details screen outside the designed Analytics surface.
import { useCallback, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { useFocusEffect } from 'expo-router';
import { Card, Text, Button, Field, formatMoney, copy } from '../../ui';
import { AmountField } from '../../ui/AmountField';
import { useTheme } from '../../ui/useTheme';
import { useDialog } from '../../ui/DialogProvider';
import {
  loadLendings,
  recordRepayment,
  updateLending,
  deleteLending,
  type LendingRecord,
} from '../../data/lending';
import {
  pendingPaise,
  progressFraction,
  groupLendings,
  validateRepayment,
  type LendingGroup,
} from '../../domain/lending';
import { formatPaise, parseAmount } from '../../domain/amount';

/** Fields the edit dialog hands back to the section. */
export interface LendingEdit {
  readonly borrowerName: string;
  readonly amountPaise: number;
  readonly lentAt: number;
  readonly note: string | null;
}

/** Display date for a loan: e.g. "5 Jan 2026". */
function formatLentAt(ms: number): string {
  return new Date(ms).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** The expansion key: the same trimmed, lower-cased key groupLendings uses. */
function groupKey(group: LendingGroup): string {
  return group.borrowerName.trim().toLowerCase();
}

interface RepayLendingDialogProps {
  readonly record: LendingRecord;
  readonly onCancel: () => void;
  readonly onRepaid: (amountPaise: number) => void | Promise<void>;
}

export function RepayLendingDialog({
  record,
  onCancel,
  onRepaid,
}: RepayLendingDialogProps) {
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const parsed = parseAmount(amount);
    if ('errorKey' in parsed) {
      setError(copy[parsed.errorKey]);
      return;
    }
    if (!validateRepayment(record, parsed.paise).ok) {
      setError(copy.lending.repayInvalid);
      return;
    }
    setSaving(true);
    try {
      await onRepaid(parsed.paise);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card style={{ padding: 16, margin: 16, maxWidth: 500, alignSelf: 'center' }}>
      <Text variant="secondary" style={{ marginBottom: 4, fontSize: 18 }}>
        {copy.lending.repay}
      </Text>
      <Text variant="muted">{record.borrowerName}</Text>
      <Text variant="muted" style={{ marginBottom: 12 }}>
        {`${copy.lending.pending} ${formatMoney(pendingPaise(record))}`}
      </Text>
      <AmountField
        value={amount}
        onChangeText={(value) => {
          setAmount(value);
          setError('');
        }}
        error={error}
      />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 24 }}>
        <Button variant="secondary" onPress={onCancel} accessibilityLabel={copy.cancel}>
          {copy.cancel}
        </Button>
        <Button
          variant="primary"
          onPress={handleSave}
          disabled={saving}
          accessibilityLabel={copy.save}
        >
          {copy.save}
        </Button>
      </View>
    </Card>
  );
}

interface EditLendingDialogProps {
  readonly record: LendingRecord;
  readonly onCancel: () => void;
  readonly onSaved: (patch: LendingEdit) => void | Promise<void>;
}

export function EditLendingDialog({
  record,
  onCancel,
  onSaved,
}: EditLendingDialogProps) {
  const { tokens } = useTheme();
  const [borrowerName, setBorrowerName] = useState(record.borrowerName);
  const [amount, setAmount] = useState(() => formatPaise(record.amountPaise));
  const [lentAt, setLentAt] = useState(() => new Date(record.lentAt));
  const [note, setNote] = useState(record.note ?? '');
  const [amountError, setAmountError] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);

  const canSave = borrowerName.trim() !== '' && amount.trim() !== '';

  const handleSave = () => {
    if (!canSave) return;
    const parsed = parseAmount(amount);
    if ('errorKey' in parsed) {
      setAmountError(copy[parsed.errorKey]);
      return;
    }
    // Warn before saving (not before opening), per the owner's 8A.3 decision.
    Alert.alert(copy.lending.editWarning, undefined, [
      { text: copy.cancel, style: 'cancel' },
      {
        text: copy.lending.editConfirm,
        onPress: () => {
          void onSaved({
            borrowerName: borrowerName.trim(),
            amountPaise: parsed.paise,
            lentAt: lentAt.getTime(),
            note: note.trim() === '' ? null : note,
          });
        },
      },
    ]);
  };

  const onDateChange = (event: DateTimePickerEvent, picked?: Date) => {
    setShowDatePicker(false);
    if (event.type !== 'set' || !picked) return;
    setLentAt(picked);
  };

  return (
    <Card style={{ padding: 16, margin: 16, maxWidth: 500, alignSelf: 'center' }}>
      <Text variant="secondary" style={{ marginBottom: 8, fontSize: 18 }}>
        {copy.lending.edit}
      </Text>

      <Field
        label={copy.toWhom}
        value={borrowerName}
        onChangeText={setBorrowerName}
        accessibilityLabel={copy.toWhom}
      />

      <Text variant="muted" style={{ marginBottom: 8 }}>
        {copy.amount}
      </Text>
      <AmountField
        value={amount}
        onChangeText={(value) => {
          setAmount(value);
          setAmountError('');
        }}
        error={amountError}
      />

      <Text variant="muted" style={{ marginBottom: 8 }}>
        {copy.lending.lentOn}
      </Text>
      <Pressable
        onPress={() => setShowDatePicker(true)}
        accessibilityRole="button"
        accessibilityLabel={`${copy.lending.lentOn}: ${formatLentAt(lentAt.getTime())}`}
        style={{
          minHeight: 44,
          justifyContent: 'center',
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderWidth: 1,
          borderColor: tokens.border,
          borderRadius: 8,
          backgroundColor: tokens.interactive,
          marginBottom: 16,
        }}
      >
        <Text>{formatLentAt(lentAt.getTime())}</Text>
      </Pressable>
      {showDatePicker && (
        <DateTimePicker
          value={lentAt}
          mode="date"
          display="default"
          onChange={onDateChange}
        />
      )}

      <Field
        label={copy.whatWasThisFor}
        value={note}
        onChangeText={setNote}
        accessibilityLabel={copy.whatWasThisFor}
      />

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 24 }}>
        <Button variant="secondary" onPress={onCancel} accessibilityLabel={copy.cancel}>
          {copy.cancel}
        </Button>
        <Button
          variant="primary"
          onPress={handleSave}
          disabled={!canSave}
          accessibilityLabel={copy.saveChanges}
        >
          {copy.saveChanges}
        </Button>
      </View>
    </Card>
  );
}

export function LendingDetails() {
  const [records, setRecords] = useState<LendingRecord[] | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const { tokens } = useTheme();
  const { open, close } = useDialog();

  const refresh = useCallback(async () => {
    try {
      setRecords(await loadLendings());
    } catch {
      setRecords([]);
    }
  }, []);

  const reloadOnFocus = useCallback(() => {
    let cancelled = false;
    void loadLendings()
      .then((rows) => {
        if (!cancelled) setRecords(rows);
      })
      .catch(() => {
        if (!cancelled) setRecords([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useFocusEffect(reloadOnFocus);

  const handleRepay = useCallback(
    (record: LendingRecord) => {
      open({
        children: (
          <RepayLendingDialog
            record={record}
            onCancel={close}
            onRepaid={async (amountPaise) => {
              const updated = await recordRepayment(record.id, amountPaise);
              if (!updated) return;
              close();
              await refresh();
            }}
          />
        ),
      });
    },
    [open, close, refresh],
  );

  const handleEdit = useCallback(
    (record: LendingRecord) => {
      open({
        children: (
          <EditLendingDialog
            record={record}
            onCancel={close}
            onSaved={async (patch) => {
              await updateLending(record.id, patch);
              close();
              await refresh();
            }}
          />
        ),
      });
    },
    [open, close, refresh],
  );

  const handleDelete = useCallback(
    (record: LendingRecord, group: LendingGroup) => {
      Alert.alert(
        copy.lending.deleteConfirm(record.borrowerName, formatMoney(record.amountPaise)),
        undefined,
        [
          { text: copy.cancel, style: 'cancel' },
          {
            text: copy.lending.delete,
            style: 'destructive',
            onPress: async () => {
              await deleteLending(record.id);
              if (group.records.length <= 1) setExpanded(null);
              await refresh();
            },
          },
        ],
      );
    },
    [refresh],
  );

  if (records === null) return null;

  const total = records.reduce((sum, record) => sum + pendingPaise(record), 0);
  const groups = groupLendings(records);

  return (
    <Card>
      <Text
        style={{
          fontFamily: tokens.fontHeading,
          fontSize: 18,
          fontWeight: '700',
          color: tokens.text,
        }}
      >
        {copy.lending.title}
      </Text>
      <Text style={{ color: tokens.text, marginTop: 4 }}>
        {`${copy.lending.total} ${formatMoney(total)}`}
      </Text>

      {records.length === 0 ? (
        <Text variant="muted" style={{ marginTop: 8 }}>
          {copy.lending.empty}
        </Text>
      ) : (
        groups.map((group, index) => {
          const key = groupKey(group);
          const isExpanded = expanded === key;
          const pending = pendingPaise(group);
          const percent = Math.min(
            100,
            Math.max(0, progressFraction(group) * 100),
          );
          return (
            <View key={key} style={{ marginTop: 12 }}>
              <Pressable
                testID={`lending-row-${index}`}
                onPress={() => setExpanded(isExpanded ? null : key)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isExpanded }}
                accessibilityLabel={`${group.borrowerName}, ${copy.lending.pending} ${formatMoney(pending)}, ${copy.lending.returned} ${formatMoney(group.repaidPaise)}`}
                style={{ minHeight: 44, justifyContent: 'center' }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                  }}
                >
                  <Text style={{ color: tokens.text }}>{group.borrowerName}</Text>
                  <Text style={{ color: tokens.text }}>
                    {`${copy.lending.pending} ${formatMoney(pending)}`}
                  </Text>
                </View>
                <Text variant="muted">
                  {`${copy.lending.returned} ${formatMoney(group.repaidPaise)}`}
                </Text>
                <View
                  accessibilityRole="progressbar"
                  accessibilityLabel={`${group.borrowerName}: ${Math.round(percent)}%`}
                  accessibilityValue={{ min: 0, max: 100, now: Math.round(percent) }}
                  style={{
                    height: 6,
                    backgroundColor: tokens.interactive,
                    borderRadius: 3,
                    overflow: 'hidden',
                    marginTop: 6,
                  }}
                >
                  <View
                    testID={`lending-progress-${index}`}
                    style={{
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: tokens.primary,
                      width: `${percent}%`,
                    }}
                  />
                </View>
              </Pressable>

              {isExpanded && (
                <View style={{ marginTop: 8 }}>
                  {group.records.map((record, memberIndex) => (
                    <View
                      key={record.id}
                      testID={`lending-loan-${index}-${memberIndex}`}
                      style={{ marginTop: 8 }}
                    >
                      <Text style={{ color: tokens.text }}>
                        {`${formatMoney(record.amountPaise)} · ${formatLentAt(record.lentAt)}`}
                      </Text>
                      <Text variant="muted">
                        {`${copy.lending.pending} ${formatMoney(pendingPaise(record))}`}
                      </Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                        <Button
                          variant="secondary"
                          onPress={() => handleRepay(record)}
                          accessibilityLabel={`${copy.lending.repay} ${record.borrowerName}`}
                        >
                          {copy.lending.repay}
                        </Button>
                        <Button
                          variant="secondary"
                          onPress={() => handleEdit(record)}
                          accessibilityLabel={`${copy.lending.edit} ${record.borrowerName}`}
                        >
                          {copy.lending.edit}
                        </Button>
                        <Button
                          variant="danger"
                          onPress={() => handleDelete(record, group)}
                          accessibilityLabel={`${copy.lending.delete} ${record.borrowerName}`}
                        >
                          {copy.lending.delete}
                        </Button>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          );
        })
      )}
    </Card>
  );
}
