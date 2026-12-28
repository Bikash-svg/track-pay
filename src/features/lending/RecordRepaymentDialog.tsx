// Repayment dialog for one borrower (A 10.5, mockup pass A 10.5b, single
// Modal in A 10.5c). Lists the borrower's borrows oldest first with Mark paid
// / Settled pods; + Add paid amount opens the AmountStep calculator route.
import { useEffect, useState } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { Maximize2, X } from 'lucide-react-native';
import { router } from 'expo-router';
import { Button } from '../../ui/Button';
import { Text } from '../../ui/Text';
import { copy } from '../../ui/copy';
import { formatMoney } from '../../ui/Money';
import { useTheme } from '../../ui/useTheme';
import { hardShadow } from '../../ui/shadow';
import {
  borderWidth,
  iconSize,
  layout,
  radii,
  spacing,
  typeScale,
} from '../../ui/theme';
import { recordRepayment, type LendingRecord } from '../../data/lending';
import { pendingPaise } from '../../domain/lending';
import { formatLentAt } from './LendingDetails';

export interface BorrowerRepaymentController {
  readonly sorted: readonly LendingRecord[];
  readonly totalPending: number;
  readonly activeRecordCount: number;
  readonly saving: boolean;
  readonly handlePaid: (record: LendingRecord) => Promise<void>;
}

/**
 * Shared repayment state/actions for the card dialog and the full-screen
 * page. Keeps Mark paid and the sorted/pending totals in one place.
 */
export function useBorrowerRepayment(
  records: readonly LendingRecord[],
  onRecorded: () => void | Promise<void>,
): BorrowerRepaymentController {
  const sorted = [...records].sort(
    (a, b) => a.lentAt - b.lentAt || a.createdAt - b.createdAt,
  );
  const totalPending = records.reduce(
    (sum, record) => sum + pendingPaise(record),
    0,
  );
  const activeRecordCount = sorted.filter(
    (record) => pendingPaise(record) > 0,
  ).length;
  const [saving, setSaving] = useState(false);

  const handlePaid = async (record: LendingRecord) => {
    const pending = pendingPaise(record);
    if (pending <= 0 || saving) return;
    setSaving(true);
    try {
      await recordRepayment(record.id, pending);
      await onRecorded();
    } finally {
      setSaving(false);
    }
  };

  return {
    sorted,
    totalPending,
    activeRecordCount,
    saving,
    handlePaid,
  };
}

export interface RepaymentPodRowProps {
  readonly record: LendingRecord;
  readonly index: number;
  readonly saving: boolean;
  readonly onPaid: (record: LendingRecord) => void | Promise<void>;
}

/** One full-width borrow pod shared by the card dialog and full-screen page. */
export function RepaymentPodRow({
  record,
  index,
  saving,
  onPaid,
}: RepaymentPodRowProps) {
  const { tokens } = useTheme();
  const pending = pendingPaise(record);
  const settled = pending <= 0;
  return (
    <View
      style={{
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.md,
        padding: spacing.md,
        borderWidth: borderWidth.thick,
        borderColor: tokens.border,
        borderRadius: radii.sm,
        backgroundColor: settled ? tokens.surfaceLow : tokens.card,
      }}
    >
      <View style={{ flex: 1, gap: spacing.xs }}>
        <Text
          style={{
            color: tokens.text,
            fontFamily: tokens.fontNumeric,
            fontSize: typeScale.monoMd.fontSize,
            lineHeight: typeScale.monoMd.lineHeight,
          }}
        >
          {formatMoney(record.amountPaise)}
        </Text>
        <Text variant="muted">
          {`${formatLentAt(record.lentAt)} · ${copy.lending.pending} ${formatMoney(pending)}`}
        </Text>
      </View>
      {settled ? (
        <View
          style={{
            minHeight: layout.minTarget,
            paddingHorizontal: spacing.md,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radii.full,
            borderWidth: borderWidth.thick,
            borderColor: tokens.border,
            backgroundColor: tokens.surfaceMid,
          }}
        >
          <Text
            style={{
              color: tokens.textMuted,
              fontFamily: tokens.fontHeading,
              fontSize: typeScale.labelLg.fontSize,
              lineHeight: typeScale.labelLg.lineHeight,
            }}
          >
            {copy.lending.settled}
          </Text>
        </View>
      ) : (
        <Pressable
          testID={`repay-paid-${index}`}
          accessibilityRole="button"
          accessibilityLabel={`${copy.lending.paid} ${formatLentAt(record.lentAt)}`}
          accessibilityState={{ disabled: saving }}
          disabled={saving}
          onPress={() => onPaid(record)}
          style={{
            minWidth: layout.minTarget,
            minHeight: layout.minTarget,
            paddingHorizontal: spacing.lg,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radii.full,
            borderWidth: borderWidth.thick,
            borderColor: tokens.border,
            backgroundColor: tokens.primary,
          }}
        >
          <Text
            style={{
              color: tokens.onPrimary,
              fontFamily: tokens.fontHeading,
              fontSize: typeScale.labelLg.fontSize,
              lineHeight: typeScale.labelLg.lineHeight,
            }}
          >
            {copy.lending.paid}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

export interface RecordRepaymentDialogProps {
  readonly visible: boolean;
  readonly records: readonly LendingRecord[];
  readonly onCancel: () => void;
  readonly onRecorded: () => void | Promise<void>;
}

export function RecordRepaymentDialog({
  visible,
  records,
  onCancel,
  onRecorded,
}: RecordRepaymentDialogProps) {
  const { tokens } = useTheme();
  const {
    sorted,
    totalPending,
    saving,
    handlePaid,
  } = useBorrowerRepayment(records, onRecorded);
  const borrowerName = records[0]?.borrowerName ?? '';

  useEffect(() => {
    if (!visible) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onCancel();
      return true;
    });
    return () => sub.remove();
  }, [visible, onCancel]);

  if (!visible) return null;

  const handleExpand = () => {
    onCancel();
    if (borrowerName !== '') {
      router.push({
        pathname: '/lending/repayment',
        params: { name: borrowerName },
      });
    }
  };

  const handleAddPaidAmount = () => {
    onCancel();
    if (borrowerName !== '') {
      router.push({
        pathname: '/lending/repayment/amount',
        params: { name: borrowerName },
      });
    }
  };

  const circleButton = {
    minWidth: layout.minTarget,
    minHeight: layout.minTarget,
    width: layout.minTarget,
    height: layout.minTarget,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderRadius: radii.full,
    borderWidth: borderWidth.thick,
    borderColor: tokens.border,
    backgroundColor: tokens.surfaceLow,
  };

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      accessibilityViewIsModal
      onRequestClose={onCancel}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={0}
      >
        <Pressable
          onPress={onCancel}
          style={{
            flex: 1,
            backgroundColor: tokens.scrim,
            alignItems: 'center',
            justifyContent: 'center',
            padding: spacing.lg,
          }}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              {
                width: '100%',
                marginHorizontal: spacing.md,
                marginTop: spacing.xl,
                maxHeight: '85%',
                backgroundColor: tokens.card,
                borderWidth: borderWidth.thick,
                borderColor: tokens.border,
                borderRadius: radii.lg,
                padding: spacing.lg,
                gap: spacing.sm,
              },
              hardShadow(tokens.shadow),
            ]}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
              }}
            >
              <View style={{ flex: 1, gap: spacing.xs }}>
                <Text
                  style={{
                    color: tokens.text,
                    fontFamily: tokens.fontHeading,
                    fontSize: typeScale.headlineMd.fontSize,
                    lineHeight: typeScale.headlineMd.lineHeight,
                  }}
                >
                  {copy.lending.recordRepayment}
                </Text>
                <Text variant="muted">
                  {copy.lending.dueSubtitle(
                    borrowerName,
                    formatMoney(totalPending),
                  )}
                </Text>
              </View>
              <Pressable
                testID="repay-expand"
                accessibilityRole="button"
                accessibilityLabel={copy.lending.recordRepayment}
                onPress={handleExpand}
                style={circleButton}
              >
                <Maximize2 size={iconSize.md} color={tokens.text} />
              </Pressable>
              <Pressable
                testID="repay-close"
                accessibilityRole="button"
                accessibilityLabel={copy.close}
                onPress={onCancel}
                style={circleButton}
              >
                <X size={iconSize.md} color={tokens.text} />
              </Pressable>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={{
                width: '100%',
                maxHeight: layout.contentMaxWidth,
                flexShrink: 1,
              }}
              contentContainerStyle={{
                gap: spacing.sm,
                paddingVertical: spacing.xs,
              }}
            >
              {sorted.map((record, index) => (
                <RepaymentPodRow
                  key={record.id}
                  record={record}
                  index={index}
                  saving={saving}
                  onPaid={handlePaid}
                />
              ))}
            </ScrollView>

            <Pressable
              testID="repay-add-amount"
              accessibilityRole="button"
              accessibilityLabel={copy.lending.addPaidAmount}
              onPress={handleAddPaidAmount}
              style={{
                width: '100%',
                minHeight: layout.minTarget,
                paddingHorizontal: spacing.lg,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: radii.md,
                borderWidth: borderWidth.thick,
                borderColor: tokens.border,
                backgroundColor: tokens.card,
              }}
            >
              <Text
                style={{
                  color: tokens.text,
                  fontFamily: tokens.fontHeading,
                  fontSize: typeScale.labelLg.fontSize,
                  lineHeight: typeScale.labelLg.lineHeight,
                }}
              >
                {copy.lending.addPaidAmount}
              </Text>
            </Pressable>

            <Button
              variant="secondary"
              onPress={onCancel}
              accessibilityLabel={copy.cancel}
              style={{ width: '100%', minHeight: layout.minTarget }}
            >
              {copy.cancel}
            </Button>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
