// Category totals for Analytics (Step B D4.4, restyled for ST5). One row per
// category with a proportional linear bar and the amount in JetBrains Mono.
// All five categories always render, even when their total is zero, so the
// list never jumps. Empty state uses COPY.md exact text.
//
// All amounts are integer paise. Colour values come from tokens only.
//
import React from 'react';
import { View } from 'react-native';
import type { Payment } from '../../data/payments';
import { Card } from '../../ui/Card';
import { categoryTotals } from '../../domain/analytics';
import { MetricText } from '../../ui/MetricText';
import { Text } from '../../ui/Text';
import { useTheme } from '../../ui/useTheme';
import { copy } from '../../ui/copy';
import { borderWidth, radii, spacing, typeScale } from '../../ui/theme';

interface CategoryBarsProps {
  readonly payments: readonly Payment[];
  readonly year: number;
  readonly month: number;
}

export function CategoryBars({ payments, year, month }: CategoryBarsProps) {
  const { tokens } = useTheme();
  const totals = categoryTotals(payments, year, month);
  const entries = Object.entries(totals);
  const monthlyTotal = entries.reduce((sum, [, value]) => sum + value, 0);
  const maxTotal = Math.max(...entries.map(([, value]) => value), 1);

  return (
    <Card>
      <Text style={typeScale.titleMd}>{copy.categoriesTitle}</Text>
      <View style={{ marginTop: spacing.md, gap: spacing.md }}>
        {entries.map(([category, value]) => (
          <View key={category} testID={`category-row-${category}`} style={{ gap: spacing.xs }}>
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                gap: spacing.sm,
              }}
            >
              <Text variant="secondary" style={[typeScale.bodySm, { flexShrink: 1 }]}>
                {category}
              </Text>
              <MetricText value={value} size="small" />
            </View>
            <View
              style={{
                height: spacing.sm,
                backgroundColor: tokens.surfaceLow,
                borderRadius: radii.full,
                borderWidth: borderWidth.thick,
                borderColor: tokens.border,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  height: '100%',
                  borderRadius: radii.full,
                  backgroundColor: tokens.primary,
                  width: `${(value / maxTotal) * 100}%`,
                }}
              />
            </View>
          </View>
        ))}
      </View>
      {monthlyTotal === 0 ? (
        <Text variant="muted" style={[typeScale.bodySm, { marginTop: spacing.md }]}>
          {copy.noSpendingThisMonth}
        </Text>
      ) : null}
    </Card>
  );
}
