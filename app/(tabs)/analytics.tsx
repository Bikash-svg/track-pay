// Analytics screen (Step 5.4, restyled for ST5). The trajectory chart and all
// pace/limit/month maths stay as built in Track A; only the visual shell and
// approved copy change. Step 7.3b reads the saved monthly limit on focus so
// the ceiling, pace and trend reflect what Settings stored; Analytics has no
// limit editor of its own.
import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Screen } from '../../src/ui/Screen';
import { Card } from '../../src/ui/Card';
import { Text } from '../../src/ui/Text';
import { formatMoney } from '../../src/ui/Money';
import { copy } from '../../src/ui/copy';
import { usePayments } from '../../src/data/payments';
import { getLimit } from '../../src/data/settings';
import { TrajectoryChart } from '../../src/features/analytics/TrajectoryChart';
import { CategoryBars } from '../../src/features/analytics/CategoryBars';
import { WeekdayBars } from '../../src/features/analytics/WeekdayBars';
import { TopPayees } from '../../src/features/analytics/TopPayees';
import { MonthlyTrend } from '../../src/features/analytics/MonthlyTrend';
import { MonthCalendar } from '../../src/features/analytics/MonthCalendar';
import { LendingPod } from '../../src/features/lending/LendingPod';
import { paceSummary } from '../../src/domain/paceSummary';
import { monthlyTotal } from '../../src/domain/analytics';
import { useTheme } from '../../src/ui/useTheme';
import {
  borderWidth,
  layout,
  radii,
  spacing,
  typeScale,
} from '../../src/ui/theme';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export default function AnalyticsScreen() {
  const { payments } = usePayments();
  const { tokens } = useTheme();
  const now = new Date();
  const [displayDate, setDisplayDate] = useState(() => new Date());
  const [limit, setLimit] = useState<number | null>(null);

  // Step 7.3b: reload the saved limit whenever Analytics regains focus.
  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      void getLimit().then((val) => {
        if (mounted) setLimit(val);
      });
      return () => {
        mounted = false;
      };
    }, []),
  );

  const pace = paceSummary(payments, limit, now);
  const versus = pace.versusLastMonth;
  const spent = monthlyTotal(payments, now.getFullYear(), now.getMonth());
  const hasLimit = limit !== null && limit > 0;
  const percent =
    hasLimit && limit !== null ? Math.round((spent / limit) * 100) : 0;

  const versusText =
    versus.percentChange === null
      ? `vs last month, same days: — (${formatMoney(Math.abs(versus.diff))})`
      : `vs last month, same days: ${versus.diff > 0 ? '+' : ''}${versus.percentChange}% (${formatMoney(Math.abs(versus.diff))})`;

  return (
    <Screen padTop={false}>
      <View style={{ gap: spacing.lg }}>
        <View style={{ gap: spacing.xs }}>
          <Text style={typeScale.displayLgMobile}>Analytics</Text>
          <Text variant="muted" style={typeScale.bodySm}>
            {copy.analyticsBasedOn(MONTH_NAMES[now.getMonth()] ?? '', now.getFullYear())}
          </Text>
        </View>

        <LendingPod showBorrowers />

        <Card>
          <Text style={typeScale.titleMd}>{copy.monthlyLimitPace}</Text>
          {hasLimit ? (
            <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: spacing.sm,
                }}
              >
                <Text variant="muted" style={typeScale.bodySm}>
                  {copy.percentUsed(percent)}
                </Text>
                <Text variant="numeric" style={typeScale.monoSm}>
                  {copy.limitInline(formatMoney(limit ?? 0))}
                </Text>
              </View>
              <View
                style={{
                  height: layout.progressHeight,
                  borderRadius: radii.full,
                  borderWidth: borderWidth.thick,
                  borderColor: tokens.border,
                  backgroundColor: tokens.surfaceLow,
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    height: '100%',
                    width: `${Math.min(percent, 100)}%`,
                    backgroundColor: tokens.primary,
                  }}
                />
              </View>
            </View>
          ) : null}

          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: spacing.md,
              marginTop: spacing.lg,
            }}
          >
            <View style={{ flex: 1, gap: spacing.xs }}>
              <Text variant="muted" style={typeScale.labelSm}>
                {copy.dailyAvg}
              </Text>
              <Text variant="numeric" style={typeScale.monoMd}>
                {formatMoney(pace.dailyAverage)}
              </Text>
            </View>
            <View style={{ flex: 1, gap: spacing.xs }}>
              <Text variant="muted" style={typeScale.labelSm}>
                {copy.projected}
              </Text>
              <Text variant="numeric" style={typeScale.monoMd}>
                {formatMoney(pace.projectedMonthEnd)}
              </Text>
              <Text variant="muted" style={typeScale.bodySm}>
                estimate
              </Text>
            </View>
          </View>
          <Text variant="muted" style={[typeScale.bodySm, { marginTop: spacing.md }]}>
            {versusText}
          </Text>
        </Card>

        <TrajectoryChart payments={payments} limit={limit} now={now} />

        <CategoryBars
          payments={payments}
          year={now.getFullYear()}
          month={now.getMonth()}
        />
        <MonthlyTrend payments={payments} limit={limit} now={now} />
        <TopPayees
          payments={payments}
          year={now.getFullYear()}
          month={now.getMonth()}
        />
        <WeekdayBars
          payments={payments}
          year={now.getFullYear()}
          month={now.getMonth()}
        />
        <MonthCalendar
          payments={payments}
          displayDate={displayDate}
          today={now}
          onChangeMonth={setDisplayDate}
        />
      </View>
    </Screen>
  );
}
