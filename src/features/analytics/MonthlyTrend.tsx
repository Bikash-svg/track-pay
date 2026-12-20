// Six-month spending trend for Analytics (Step B D4.4, restyled for ST5).
// One bar per month (last six, including the current month) scaled to the
// highest month, amounts in JetBrains Mono. The monthly limit is shown as
// text. All maths still comes from monthlyTotal().
//
// All amounts are integer paise. Colour values come from tokens only.
//
import React from 'react';
import { ScrollView, View } from 'react-native';
import type { Payment } from '../../data/payments';
import { monthlyTotal } from '../../domain/analytics';
import { Card } from '../../ui/Card';
import { formatMoney } from '../../ui/Money';
import { MetricText } from '../../ui/MetricText';
import { Text } from '../../ui/Text';
import { useTheme } from '../../ui/useTheme';
import { copy } from '../../ui/copy';
import {
  borderWidth,
  layout,
  radii,
  spacing,
  typeScale,
} from '../../ui/theme';

interface MonthlyTrendProps {
  readonly payments: readonly Payment[];
  readonly limit: number | null;
  readonly now: Date;
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function monthShortName(month: number): string {
  return MONTH_NAMES[month] ?? '';
}

export function MonthlyTrend({ payments, limit, now }: MonthlyTrendProps) {
  const { tokens } = useTheme();

  const months: { year: number; month: number; total: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      year: d.getFullYear(),
      month: d.getMonth(),
      total: monthlyTotal(payments, d.getFullYear(), d.getMonth()),
    });
  }

  const maxTotal = Math.max(...months.map((m) => m.total), 1);

  return (
    <Card>
      <Text style={typeScale.titleMd}>{copy.sixMonthTrend}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ minWidth: '100%', gap: spacing.xs }}
      >
      <View
        testID="trend-bars"
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexGrow: 1,
          height: layout.avatarLarge * 2,
          marginTop: spacing.md,
          gap: spacing.xs,
        }}
      >
        {months.map((m, index) => (
          <View
            key={`${m.year}-${m.month}`}
            style={{ alignItems: 'center', flex: 1, minWidth: layout.minTarget, gap: spacing.xs }}
          >
            <View style={{ flex: 1, width: '100%', justifyContent: 'flex-end', alignItems: 'center' }}>
              <View
                testID={`trend-bar-${index}`}
                style={{
                  height: `${(m.total / maxTotal) * 100}%`,
                  backgroundColor: tokens.primary,
                  width: spacing.md,
                  borderWidth: borderWidth.thick,
                  borderColor: tokens.border,
                  borderTopLeftRadius: radii.sm,
                  borderTopRightRadius: radii.sm,
                }}
              />
            </View>
            <MetricText value={m.total} size="small" style={{ textAlign: 'center' }} />
            <Text
              variant="numeric"
              style={{ fontSize: typeScale.monoSm.fontSize, color: tokens.textMuted, textAlign: 'center' }}
            >
              {monthShortName(m.month)}
            </Text>
          </View>
        ))}
      </View>
      </ScrollView>
      {limit !== null && limit > 0 ? (
        <Text variant="numeric" style={[typeScale.monoSm, { marginTop: spacing.md, color: tokens.textMuted }]}>
          {copy.limitInline(formatMoney(limit))}
        </Text>
      ) : null}
    </Card>
  );
}
