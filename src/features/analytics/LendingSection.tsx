// Analytics lending section (Phase 8A.2). A plain Card listing the total
// still owed and one row per borrower, with pending/returned amounts and a
// progress bar for returned ÷ lent. Lending is separate from payment totals:
// this section only reads src/data/lending.ts and never changes spend,
// analytics, limits or notifications.
//
// Owner-approved exception to the Track B design boundary: a functional
// lending section on the already-designed Analytics screen.
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Card, Text, formatMoney, copy } from '../../ui';
import { useTheme } from '../../ui/useTheme';
import { loadLendings, type LendingRecord } from '../../data/lending';
import { pendingPaise, progressFraction, groupLendings } from '../../domain/lending';

export function LendingSection() {
  const [records, setRecords] = useState<LendingRecord[] | null>(null);
  const { tokens } = useTheme();

  const reload = useCallback(() => {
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

  useFocusEffect(reload);

  if (records === null) return null;

  const total = records.reduce((sum, record) => sum + pendingPaise(record), 0);
  const groups = groupLendings(records);

  return (
    <Card>
      <Text
        style={{
          fontFamily: tokens.fontHeading,
          fontSize: 18,
          fontWeight: '700',
          color: tokens.text,
        }}
      >
        {copy.lending.title}
      </Text>
      <Text style={{ color: tokens.text, marginTop: 4 }}>
        {`${copy.lending.total} ${formatMoney(total)}`}
      </Text>

      {records.length === 0 ? (
        <Text variant="muted" style={{ marginTop: 8 }}>
          {copy.lending.empty}
        </Text>
      ) : (
        groups.map((group, index) => {
          const pending = pendingPaise(group);
          const percent = Math.min(
            100,
            Math.max(0, progressFraction(group) * 100),
          );
          return (
            <View
              key={group.borrowerName}
              testID={`lending-row-${index}`}
              accessible
              accessibilityLabel={`${group.borrowerName}, ${copy.lending.pending} ${formatMoney(pending)}, ${copy.lending.returned} ${formatMoney(group.repaidPaise)}`}
              style={{ marginTop: 12 }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                }}
              >
                <Text style={{ color: tokens.text }}>{group.borrowerName}</Text>
                <Text style={{ color: tokens.text }}>
                  {`${copy.lending.pending} ${formatMoney(pending)}`}
                </Text>
              </View>
              <Text variant="muted">
                {`${copy.lending.returned} ${formatMoney(group.repaidPaise)}`}
              </Text>
              <View
                accessibilityRole="progressbar"
                accessibilityLabel={`${group.borrowerName}: ${Math.round(percent)}%`}
                accessibilityValue={{ min: 0, max: 100, now: Math.round(percent) }}
                style={{
                  height: 6,
                  backgroundColor: tokens.interactive,
                  borderRadius: 3,
                  overflow: 'hidden',
                  marginTop: 6,
                }}
              >
                <View
                  testID={`lending-progress-${index}`}
                  style={{
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: tokens.primary,
                    width: `${percent}%`,
                  }}
                />
              </View>
            </View>
          );
        })
      )}
    </Card>
  );
}
