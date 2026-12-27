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
import { router, useFocusEffect } from 'expo-router';
import { Card, FolderCard, Text, Button, Field, formatMoney, copy } from '../../ui';
import { ArrowLeft, ChevronRight, Handshake } from 'lucide-react-native';
import { AmountField } from '../../ui/AmountField';
import { useTheme } from '../../ui/useTheme';
import {
  borderWidth,
  iconSize,
  layout,
  radii,
  spacing,
  typeScale,
  type Palette,
} from '../../ui/theme';
import {
  loadLendings,
  type LendingRecord,
} from '../../data/lending';
import {
  pendingPaise,
  progressFraction,
  groupLendings,
  validateRepayment,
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
export function formatLentAt(ms: number): string {
  return new Date(ms).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

const MONOGRAM_KEYS = [
  'accentGreen',
  'accentCyan',
  'accentPink',
  'accentPurple',
  'accentAmber',
] as const;

export function initialsForName(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function monogramColour(name: string, tokens: Palette): string {
  const code = name.length > 0 ? name.charCodeAt(0) : 0;
  return tokens[MONOGRAM_KEYS[code % MONOGRAM_KEYS.length]];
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
    <Card style={{ padding: spacing.lg, margin: spacing.lg, maxWidth: layout.contentMaxWidth, alignSelf: 'center' }}>
      <Text variant="secondary" style={{ marginBottom: spacing.xs, fontSize: typeScale.headlineMd.fontSize }}>
        {copy.lending.repay}
      </Text>
      <Text variant="muted">{record.borrowerName}</Text>
      <Text variant="muted" style={{ marginBottom: spacing.md }}>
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
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xl }}>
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
    <Card style={{ padding: spacing.lg, margin: spacing.lg, maxWidth: layout.contentMaxWidth, alignSelf: 'center' }}>
      <Text variant="secondary" style={{ marginBottom: spacing.sm, fontSize: typeScale.headlineMd.fontSize }}>
        {copy.lending.edit}
      </Text>

      <Field
        label={copy.toWhom}
        value={borrowerName}
        onChangeText={setBorrowerName}
        accessibilityLabel={copy.toWhom}
      />

      <Text variant="muted" style={{ marginBottom: spacing.sm }}>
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

      <Text variant="muted" style={{ marginBottom: spacing.sm }}>
        {copy.lending.lentOn}
      </Text>
      <Pressable
        onPress={() => setShowDatePicker(true)}
        accessibilityRole="button"
        accessibilityLabel={`${copy.lending.lentOn}: ${formatLentAt(lentAt.getTime())}`}
        style={{
          minHeight: layout.minTarget,
          justifyContent: 'center',
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          borderWidth: borderWidth.thick,
          borderColor: tokens.border,
          borderRadius: radii.sm,
          backgroundColor: tokens.interactive,
          marginBottom: spacing.lg,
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

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xl }}>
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

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export function LendingDetails() {
  const [records, setRecords] = useState<LendingRecord[] | null>(null);
  const { tokens } = useTheme();

  const reload = useCallback(() => {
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

  useFocusEffect(reload);

  if (records === null) return null;

  const total = records.reduce((sum, record) => sum + pendingPaise(record), 0);
  const groups = groupLendings(records);
  const activeCount = groups.filter((group) => pendingPaise(group) > 0).length;

  return (
    <View style={{ gap: spacing.md }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: spacing.sm,
        }}
      >
        <Pressable
          testID="lending-back"
          onPress={goBack}
          accessibilityRole="button"
          accessibilityLabel={copy.pending.back}
          style={{
            minWidth: layout.minTarget,
            minHeight: layout.minTarget,
            width: layout.minTarget,
            height: layout.minTarget,
            borderRadius: radii.sm,
            borderWidth: borderWidth.thick,
            borderColor: tokens.border,
            backgroundColor: tokens.surfaceLow,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ArrowLeft size={iconSize.lg} color={tokens.text} />
        </Pressable>
        <Text
          style={{
            flex: 1,
            textAlign: 'center',
            fontFamily: tokens.fontHeading,
            fontSize: typeScale.headlineMd.fontSize,
            lineHeight: typeScale.headlineMd.lineHeight,
            color: tokens.text,
          }}
        >
          {copy.lending.title}
        </Text>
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
          <Text
            style={{
              fontFamily: tokens.fontNumeric,
              fontSize: typeScale.monoSm.fontSize,
              lineHeight: typeScale.monoSm.lineHeight,
            }}
          >
            {copy.lending.activeCount(activeCount)}
          </Text>
        </View>
      </View>

      <FolderCard tabColor={tokens.accentPink}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.sm,
          }}
        >
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Text
              variant="muted"
              style={{
                fontFamily: tokens.fontHeading,
                fontSize: typeScale.labelSm.fontSize,
                lineHeight: typeScale.labelSm.lineHeight,
              }}
            >
              {copy.lending.total}
            </Text>
            <Text
              style={{
                fontFamily: tokens.fontNumeric,
                fontSize: typeScale.headlineLg.fontSize,
                lineHeight: typeScale.headlineLg.lineHeight,
                color: tokens.text,
              }}
            >
              {formatMoney(total)}
            </Text>
          </View>
          <Pressable
            testID="lending-add"
            onPress={() => router.push({ pathname: '/add-payment', params: { lending: '1' } })}
            accessibilityRole="button"
            accessibilityLabel={copy.lending.add}
            style={{
              minWidth: layout.minTarget,
              minHeight: layout.minTarget,
              width: layout.minTarget,
              height: layout.minTarget,
              borderRadius: radii.sm,
              borderWidth: borderWidth.thick,
              borderColor: tokens.border,
              backgroundColor: tokens.primary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              style={{
                color: tokens.onPrimary,
                fontFamily: tokens.fontHeading,
                fontSize: typeScale.headlineMd.fontSize,
                lineHeight: typeScale.headlineMd.lineHeight,
              }}
            >
              +
            </Text>
          </Pressable>
        </View>
      </FolderCard>

      {records.length === 0 ? (
        <FolderCard tabColor={tokens.accentPink}>
          <View style={{ alignItems: 'center', gap: spacing.sm }}>
            <Handshake size={iconSize.xl} color={tokens.textMuted} />
            <Text variant="muted" style={{ textAlign: 'center' }}>
              {copy.lending.empty}
            </Text>
          </View>
        </FolderCard>
      ) : (
        groups.map((group, index) => {
          const pending = pendingPaise(group);
          const percent = Math.round(
            Math.min(100, Math.max(0, progressFraction(group) * 100)),
          );
          return (
            <Pressable
              key={group.borrowerName}
              testID={`lending-row-${index}`}
              onPress={() =>
                router.push({
                  pathname: '/lending/history/[name]',
                  params: { name: group.borrowerName },
                })
              }
              accessibilityRole="button"
              accessibilityLabel={`${group.borrowerName}, ${copy.lending.pending} ${formatMoney(pending)}, ${copy.lending.returned} ${formatMoney(group.repaidPaise)}`}
              accessibilityHint={copy.lending.history}
              style={{ minHeight: layout.minTarget }}
            >
              <Card>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                  <View
                    style={{
                      width: layout.avatar,
                      height: layout.avatar,
                      borderRadius: layout.avatar / 2,
                      backgroundColor: monogramColour(group.borrowerName, tokens),
                      borderWidth: borderWidth.thick,
                      borderColor: tokens.border,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text
                      style={{
                        color: tokens.onAccent,
                        fontFamily: tokens.fontHeading,
                        fontSize: typeScale.labelLg.fontSize,
                        lineHeight: typeScale.labelLg.lineHeight,
                      }}
                    >
                      {initialsForName(group.borrowerName)}
                    </Text>
                  </View>
                  <View style={{ flex: 1, gap: spacing.xs }}>
                    <Text
                      style={{
                        fontFamily: tokens.fontHeading,
                        fontSize: typeScale.titleMd.fontSize,
                        lineHeight: typeScale.titleMd.lineHeight,
                        color: tokens.text,
                      }}
                    >
                      {group.borrowerName}
                    </Text>
                    <Text variant="muted">
                      {`${copy.lending.pending} ${formatMoney(pending)} · ${copy.lending.returned} ${formatMoney(group.repaidPaise)}`}
                    </Text>
                    <View
                      style={{
                        height: layout.progressHeight,
                        backgroundColor: tokens.surfaceLow,
                        borderRadius: radii.full,
                        borderWidth: borderWidth.thick,
                        borderColor: tokens.border,
                        overflow: 'hidden',
                        marginTop: spacing.xs,
                      }}
                    >
                      <View
                        testID={`lending-progress-${index}`}
                        style={{
                          height: '100%',
                          borderRadius: radii.full,
                          backgroundColor: tokens.primary,
                          width: `${percent}%`,
                        }}
                      />
                    </View>
                  </View>
                  <ChevronRight size={iconSize.md} color={tokens.textMuted} />
                </View>
              </Card>
            </Pressable>
          );
        })
      )}
    </View>
  );
}
