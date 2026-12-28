// Full-screen repayment page for one borrower (A 10.5b mockup pass). Shares
// the Mark paid / Add paid amount FIFO behaviour with the card dialog through
// useBorrowerRepayment in RecordRepaymentDialog.
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { ArrowLeft, Minimize2 } from 'lucide-react-native';
import { router, useFocusEffect } from 'expo-router';
import { FolderCard } from '../../ui/FolderCard';
import { Screen } from '../../ui/Screen';
import { Text } from '../../ui/Text';
import { copy } from '../../ui/copy';
import { formatMoney } from '../../ui/Money';
import { useTheme } from '../../ui/useTheme';
import {
  borderWidth,
  iconSize,
  layout,
  radii,
  spacing,
  typeScale,
} from '../../ui/theme';
import { loadLendings, type LendingRecord } from '../../data/lending';
import { initialsForName, monogramColour } from './LendingDetails';
import {
  RepaymentPodRow,
  useBorrowerRepayment,
} from './RecordRepaymentDialog';

const EMPTY_RECORDS: readonly LendingRecord[] = [];

export interface RecordRepaymentScreenProps {
  readonly name: string;
  readonly initialRecords?: readonly LendingRecord[];
}

export function RecordRepaymentScreen({
  name,
  initialRecords,
}: RecordRepaymentScreenProps) {
  const { tokens } = useTheme();
  const [records, setRecords] = useState<LendingRecord[] | null>(
    initialRecords ? [...initialRecords] : null,
  );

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

  const refresh = useCallback(async () => {
    try {
      setRecords(await loadLendings());
    } catch {
      setRecords([]);
    }
  }, []);

  const activeRecords = records ?? EMPTY_RECORDS;
  const {
    sorted,
    totalPending,
    activeRecordCount,
    saving,
    handlePaid,
  } = useBorrowerRepayment(activeRecords, refresh);

  if (records === null) return null;

  const total = records.reduce((sum, record) => sum + record.amountPaise, 0);
  const repaid = records.reduce((sum, record) => sum + record.repaidPaise, 0);
  const percent = total > 0 ? Math.round((repaid / total) * 100) : 0;

  return (
    <Screen>
      <View style={{ flex: 1, gap: spacing.md }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
          }}
        >
          <Pressable
            testID="repay-screen-back"
            accessibilityRole="button"
            accessibilityLabel={copy.pending.back}
            onPress={() => router.back()}
            style={{
              minWidth: layout.minTarget,
              minHeight: layout.minTarget,
              width: layout.minTarget,
              height: layout.minTarget,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radii.sm,
              borderWidth: borderWidth.thick,
              borderColor: tokens.border,
              backgroundColor: tokens.surfaceLow,
            }}
          >
            <ArrowLeft size={iconSize.lg} color={tokens.text} />
          </Pressable>
          <Text
            style={{
              flex: 1,
              textAlign: 'center',
              color: tokens.text,
              fontFamily: tokens.fontHeading,
              fontSize: typeScale.headlineMd.fontSize,
              lineHeight: typeScale.headlineMd.lineHeight,
            }}
          >
            {copy.lending.recordRepayment}
          </Text>
          <Pressable
            testID="repay-collapse"
            accessibilityRole="button"
            accessibilityLabel={copy.close}
            onPress={() => router.back()}
            style={{
              minWidth: layout.minTarget,
              minHeight: layout.minTarget,
              width: layout.minTarget,
              height: layout.minTarget,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radii.sm,
              borderWidth: borderWidth.thick,
              borderColor: tokens.border,
              backgroundColor: tokens.surfaceLow,
            }}
          >
            <Minimize2 size={iconSize.lg} color={tokens.text} />
          </Pressable>
        </View>

        <FolderCard tabColor={tokens.accentCyan}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
            }}
          >
            <View
              style={{
                width: layout.avatarLarge,
                height: layout.avatarLarge,
                borderRadius: layout.avatarLarge / 2,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: borderWidth.thick,
                borderColor: tokens.border,
                backgroundColor: monogramColour(name, tokens),
              }}
            >
              <Text
                style={{
                  color: tokens.onAccent,
                  fontFamily: tokens.fontHeading,
                  fontSize: typeScale.titleMd.fontSize,
                  lineHeight: typeScale.titleMd.lineHeight,
                }}
              >
                {initialsForName(name)}
              </Text>
            </View>
            <View style={{ flex: 1, gap: spacing.xs }}>
              <Text
                style={{
                  color: tokens.text,
                  fontFamily: tokens.fontHeading,
                  fontSize: typeScale.titleMd.fontSize,
                  lineHeight: typeScale.titleMd.lineHeight,
                }}
              >
                {name}
              </Text>
              <Text variant="muted">
                {copy.lending.repaidOf(
                  percent,
                  formatMoney(repaid),
                  formatMoney(total),
                )}
              </Text>
            </View>
            <View
              style={{
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.xs,
                borderRadius: radii.full,
                borderWidth: borderWidth.thick,
                borderColor: tokens.border,
                backgroundColor: tokens.accentAmber,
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
                {copy.lending.dueMoney(formatMoney(totalPending))}
              </Text>
            </View>
          </View>
        </FolderCard>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.sm,
          }}
        >
          <Text
            style={{
              color: tokens.text,
              fontFamily: tokens.fontHeading,
              fontSize: typeScale.titleMd.fontSize,
              lineHeight: typeScale.titleMd.lineHeight,
            }}
          >
            {copy.lending.entries}
          </Text>
          <Text variant="muted">
            {copy.lending.unpaid(activeRecordCount)}
          </Text>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={{ flex: 1, width: '100%' }}
          contentContainerStyle={{ gap: spacing.sm }}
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

        <View style={{ gap: spacing.sm }}>
          <Pressable
            testID="screen-add-paid-amount"
            accessibilityRole="button"
            accessibilityLabel={copy.lending.addPaidAmount}
            onPress={() =>
              router.push({
                pathname: '/lending/repayment/amount',
                params: { name },
              })
            }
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
          <Pressable
            testID="screen-cancel"
            accessibilityRole="button"
            accessibilityLabel={copy.cancel}
            onPress={() => router.back()}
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
              {copy.cancel}
            </Text>
          </Pressable>
        </View>
      </View>
    </Screen>
  );
}
