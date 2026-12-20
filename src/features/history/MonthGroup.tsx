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
}: MonthGroupProps) {
  const { tokens } = useTheme();
  const [open, setOpen] = useState(defaultOpen);
  const monthTotal =
    totalPaise ?? payments.reduce((sum, p) => sum + p.amountPaise, 0);
  const monthName = new Date(year, month, 1).toLocaleString('en-IN', {
    month: 'long',
  });

  return (
    <View>
      <Pressable
        testID="month-group-header"
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={{
          flexDirection: 'row',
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
          }}
        >
          {`Spent ${formatMoney(monthTotal)}`}
        </Text>
      </Pressable>
      {open &&
        payments.map((p) => (
          <PayRow
            key={p.id}
            avatarLetter={(p.payeeName || 'F')[0].toUpperCase()}
            name={p.label || p.payeeName}
            amountPaise={p.amountPaise}
            status="Done"
            date={dateLabel(new Date(p.createdAt), now)}
            category={p.category}
            notVerified={!p.reviewed}
            onPress={() => onRowPress(p)}
          />
        ))}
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
