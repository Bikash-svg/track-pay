// Top five payees for Analytics (Step B D4.4, restyled for ST5). A summary
// row names the top payee, then a ranked list shows each payee's total and
// payment count, amounts in JetBrains Mono. Ranking and the five-entry cap
// live in topFivePayees() in src/domain/analytics.ts.
//
// All amounts are integer paise. Colour values come from tokens only.
//
import React from 'react';
import { View } from 'react-native';
import type { Payment } from '../../data/payments';
import { Card } from '../../ui/Card';
import { topFivePayees } from '../../domain/analytics';
import { MetricText } from '../../ui/MetricText';
import { Text } from '../../ui/Text';
import { useTheme } from '../../ui/useTheme';
import { copy } from '../../ui/copy';
import { spacing, typeScale } from '../../ui/theme';

interface TopPayeesProps {
  readonly payments: readonly Payment[];
  readonly year: number;
  readonly month: number;
}

export function TopPayees({ payments, year, month }: TopPayeesProps) {
  const { tokens } = useTheme();
  const payees = topFivePayees(payments, year, month);

  return (
    <Card>
      <Text style={typeScale.titleMd}>{copy.topPayeesTitle}</Text>
      {payees.length === 0 ? (
        <Text variant="muted" style={[typeScale.bodySm, { marginTop: spacing.sm }]}>
          {copy.noSpendingThisMonth}
        </Text>
      ) : null}
      {payees.length > 0 ? (
        <View
          style={{
            marginTop: spacing.md,
            paddingVertical: spacing.sm,
            borderTopWidth: 0,
            borderBottomWidth: 0,
            gap: spacing.sm,
          }}
        >
          <Text style={typeScale.bodySm}>
            {copy.topPayeeSummary(payees[0]!.payeeName)}
          </Text>
          {payees.map((payee, index) => (
            <View
              key={payee.payeeName}
              testID={`top-payee-${index}`}
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                gap: spacing.md,
              }}
            >
              <Text
                variant="secondary"
                style={[typeScale.bodySm, { flexShrink: 1 }]}
              >
                {`${index + 1}. ${payee.payeeName}`}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs }}>
                <MetricText value={payee.totalPaise} size="small" />
                <Text
                  variant="numeric"
                  style={{ fontSize: typeScale.monoSm.fontSize, color: tokens.textMuted }}
                >
                  {`(${payee.count})`}
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}
