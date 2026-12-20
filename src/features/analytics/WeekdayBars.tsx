// Weekday totals for Analytics (Step B D4.4, restyled for ST5). Seven bars,
// one per weekday, scaled to the highest weekday total. Sunday is index 0,
// matching weekdayTotals(). Amounts in JetBrains Mono.
//
// All amounts are integer paise. Colour values come from tokens only.
//
import React from 'react';
import { ScrollView, View } from 'react-native';
import type { Payment } from '../../data/payments';
import { Card } from '../../ui/Card';
import { weekdayTotals } from '../../domain/analytics';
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

interface WeekdayBarsProps {
  readonly payments: readonly Payment[];
  readonly year: number;
  readonly month: number;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function WeekdayBars({ payments, year, month }: WeekdayBarsProps) {
  const { tokens } = useTheme();
  const totals = weekdayTotals(payments, year, month);
  const maxTotal = Math.max(...totals, 1);
  const anySpend = totals.some((value) => value > 0);

  return (
    <Card>
      <Text style={typeScale.titleMd}>{copy.weekdaysTitle}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ minWidth: '100%', gap: spacing.xs }}
      >
      <View
        testID="weekday-bars"
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexGrow: 1,
          marginTop: spacing.md,
          height: layout.avatarLarge * 2,
          gap: spacing.xs,
        }}
      >
        {totals.map((value, index) => (
          <View
            key={DAY_NAMES[index]}
            testID={`weekday-bar-${index}`}
            style={{ alignItems: 'center', flex: 1, minWidth: layout.minTarget, gap: spacing.xs }}
          >
            <View style={{ flex: 1, justifyContent: 'flex-end' }}>
              <View
                style={{
                  height: `${(value / maxTotal) * 100}%`,
                  backgroundColor: tokens.primary,
                  width: spacing.md,
                  borderWidth: borderWidth.thick,
                  borderColor: tokens.border,
                  borderRadius: radii.sm,
                }}
              />
            </View>
            <MetricText value={value} size="small" style={{ textAlign: 'center' }} />
            <Text
              variant="numeric"
              style={{ fontSize: typeScale.monoSm.fontSize, color: tokens.textMuted, textAlign: 'center' }}
            >
              {DAY_NAMES[index]}
            </Text>
          </View>
        ))}
      </View>
      </ScrollView>
      {!anySpend ? (
        <Text variant="muted" style={[typeScale.bodySm, { marginTop: spacing.md }]}>
          {copy.noSpendingThisMonth}
        </Text>
      ) : null}
    </Card>
  );
}
