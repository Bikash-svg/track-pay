// Analytics screen (Step 5.4). Plain Track A layout: the trajectory chart
// plus a short pace summary. Step 7.3b reads the saved monthly limit on focus
// so the ceiling, pace and trend reflect what Settings stored; Analytics has
// no limit editor of its own.
import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Screen } from '../../src/ui/Screen';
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

export default function AnalyticsScreen() {
  const { payments } = usePayments();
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

  const versusText =
    versus.percentChange === null
      ? `vs last month, same days: — (${formatMoney(Math.abs(versus.diff))})`
      : `vs last month, same days: ${versus.diff > 0 ? '+' : ''}${versus.percentChange}% (${formatMoney(Math.abs(versus.diff))})`;

  return (
    <Screen padTop={false}>
      <Text>Analytics</Text>
      <Text variant="muted">{copy.basedOnPayments}</Text>

      <LendingPod showBorrowers />

      <TrajectoryChart payments={payments} limit={limit} now={now} />

      <Text>{`Daily average ${formatMoney(pace.dailyAverage)}`}</Text>
      <Text>{`Projected month end ${formatMoney(pace.projectedMonthEnd)} (estimate)`}</Text>
      <Text>{versusText}</Text>

      <CategoryBars
        payments={payments}
        year={now.getFullYear()}
        month={now.getMonth()}
      />
      <WeekdayBars
        payments={payments}
        year={now.getFullYear()}
        month={now.getMonth()}
      />
      <TopPayees
        payments={payments}
        year={now.getFullYear()}
        month={now.getMonth()}
      />
      <MonthlyTrend payments={payments} limit={limit} now={now} />
      <MonthCalendar
        payments={payments}
        displayDate={displayDate}
        today={now}
        onChangeMonth={setDisplayDate}
      />
    </Screen>
  );
}
