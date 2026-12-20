import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../../ui/useTheme';
import { Text } from '../../ui/Text';
import { formatMoney } from '../../ui/Money';
import { PayRow } from '../../ui/PayRow';
import { borderWidth, layout, radii, spacing, typeScale } from '../../ui/theme';
import { dateLabel } from '../../domain/dateLabel';
import type { Payment } from '../../data/payments';
import type { LendingRecord } from '../../data/lending';
import { copy } from '../../ui/copy';

interface MonthGroupProps {
  readonly year: number;
  readonly month: number; // 0-indexed
  readonly payments: readonly Payment[];
  readonly now: Date;
  readonly defaultOpen: boolean;
  readonly onRowPress: (payment: Payment) => void;
  // EVALS H4: the month spend always includes every payment in the month,
  // even when the visible rows are narrowed by History search/filters.
  readonly totalPaise?: number;
  // Phase 8A.5: lending rows shown after the payment rows in the same month.
  readonly lendings?: readonly LendingRecord[];
  readonly onLendingPress?: (record: LendingRecord) => void;
  // A 6.6: selection is owned by the History screen. These are optional so
  // callers that only show rows keep the original behaviour.
  readonly selecting?: boolean;
  readonly selectedIds?: readonly string[];
  readonly onLongPressRow?: (id: string) => void;
  readonly onToggleRow?: (id: string) => void;
  readonly onToggleMonth?: (ids: string[], select: boolean) => void;
}

export function MonthGroup({
  year,
  month,
  payments,
  now,
  defaultOpen,
  onRowPress,
  totalPaise,
  lendings = [],
  onLendingPress,
  selecting = false,
  selectedIds = [],
  onLongPressRow,
  onToggleRow,
  onToggleMonth,
}: MonthGroupProps) {
  const { tokens } = useTheme();
  const [open, setOpen] = useState(defaultOpen);
  const monthTotal =
    totalPaise ??
    payments
      .filter((p) => p.direction !== 'received' && p.status === 'success')
      .reduce((sum, p) => sum + p.amountPaise, 0);
  const monthName = new Date(year, month, 1).toLocaleString('en-IN', {
    month: 'long',
  });
  const paymentIds = payments.map((p) => p.id);
  const allSelected =
    paymentIds.length > 0 && paymentIds.every((id) => selectedIds.includes(id));

  return (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <Pressable
          testID="month-group-header"
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen(!open)}
          style={{
            flex: 1,
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.sm,
            minHeight: layout.minTarget,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            backgroundColor: tokens.accentAmber,
            borderWidth: borderWidth.thick,
            borderColor: tokens.border,
            borderRadius: radii.md,
          }}
        >
          <Text
            style={{
              color: tokens.onAccent,
              fontFamily: tokens.fontHeading,
              fontSize: typeScale.titleMd.fontSize,
              lineHeight: typeScale.titleMd.lineHeight,
              flexShrink: 1,
            }}
          >
            {`${monthName} ${year}`}
          </Text>
          <Text
            style={{
              color: tokens.onAccent,
              fontFamily: tokens.fontNumeric,
              fontSize: typeScale.monoSm.fontSize,
              lineHeight: typeScale.monoSm.lineHeight,
              flexShrink: 1,
            }}
          >
            {`Spent ${formatMoney(monthTotal)}`}
          </Text>
        </Pressable>
        <Pressable
          testID={`month-select-all-${year}-${month}`}
          accessibilityRole="button"
          accessibilityLabel={allSelected ? copy.historyCancelAll : copy.historySelectAll}
          onPress={() => onToggleMonth?.(paymentIds, !allSelected)}
          style={{
            minHeight: layout.minTarget,
            paddingHorizontal: spacing.md,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: tokens.card,
            borderWidth: borderWidth.thick,
            borderColor: tokens.border,
            borderRadius: radii.md,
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
            {allSelected ? copy.historyCancelAll : copy.historySelectAll}
          </Text>
        </Pressable>
      </View>
      {open &&
        payments.map((p) => {
          const isSelected = selecting && selectedIds.includes(p.id);
          const selectionNumber = selecting
            ? selectedIds.indexOf(p.id) + 1
            : 0;
          return (
            <View key={p.id} style={{ position: 'relative', marginBottom: spacing.sm }}>
              <View pointerEvents="none">
                <PayRow
                  avatarLetter={(p.payeeName || 'F')[0].toUpperCase()}
                  name={p.label || p.payeeName}
                  amountPaise={p.amountPaise}
                  status="Done"
                  date={dateLabel(new Date(p.createdAt), now)}
                  category={p.category}
                  direction={p.direction}
                  notVerified={!p.reviewed}
                  onPress={() => onRowPress(p)}
                />
              </View>
              <Pressable
                testID={`history-row-${p.id}`}
                onPress={() => {
                  if (selecting) onToggleRow?.(p.id);
                  else onRowPress(p);
                }}
                onLongPress={() => onLongPressRow?.(p.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={
                  selectionNumber > 0
                    ? `${p.payeeName}, selected ${selectionNumber}`
                    : p.payeeName
                }
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  borderRadius: radii.md,
                }}
              />
              {selectionNumber > 0 ? (
                <View
                  testID={`history-row-badge-${p.id}`}
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    top: spacing.xs,
                    left: spacing.xs,
                    minWidth: 24,
                    height: 24,
                    borderRadius: radii.sm,
                    backgroundColor: tokens.primary,
                    borderWidth: borderWidth.thick,
                    borderColor: tokens.border,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text
                    style={{
                      color: tokens.onPrimary,
                      fontFamily: tokens.fontNumeric,
                    }}
                  >
                    {String(selectionNumber)}
                  </Text>
                </View>
              ) : null}
            </View>
          );
        })}
      {open &&
        lendings.map((record) => (
          <PayRow
            key={record.id}
            avatarLetter={(record.borrowerName || 'B')[0].toUpperCase()}
            name={record.borrowerName}
            amountPaise={record.amountPaise}
            status="Lended"
            date={dateLabel(new Date(record.lentAt), now)}
            onPress={() => onLendingPress?.(record)}
          />
        ))}
    </View>
  );
}
