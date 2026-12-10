// Lending / Due pod (Phase 8A.2, moved to src/features/lending for 8A.4).
// Shows the total still owed across every lending record and opens the
// /lending details page. With `showBorrowers` (Analytics) it also renders a
// horizontally scrollable mini-list with one display-only card per borrower.
// The header row is the tap target (not the whole card), so the mini-list can
// scroll without the pod swallowing the gesture. Lending is separate from
// payment totals: this pod only reads src/data/lending.ts and never touches
// spend, analytics, limits or notifications.
//
// Owner-approved exception to the locked Home structure (D18): the Home pod
// sits directly above the History link.
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Card, Money, Text, copy, formatMoney } from '../../ui';
import { useTheme } from '../../ui/useTheme';
import { loadLendings, type LendingRecord } from '../../data/lending';
import { groupLendings, pendingPaise } from '../../domain/lending';

// A couple of older Home screen tests replace expo-router with a minimal mock
// that only provides `router`. In that environment there is no focus effect to
// subscribe to, so fall back to a no-op rather than crashing the screen. The
// real app always has the hook, so the pod reloads whenever the screen gains
// focus.
const subscribeToFocus: (effect: () => void | (() => void)) => void =
  typeof useFocusEffect === 'function' ? useFocusEffect : () => {};

export type LendingPodProps = {
  /** Show the per-borrower mini-list (Analytics only). */
  readonly showBorrowers?: boolean;
};

export function LendingPod({ showBorrowers = false }: LendingPodProps) {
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

  subscribeToFocus(reload);

  if (records === null) return null;

  const total = records.reduce((sum, record) => sum + pendingPaise(record), 0);
  const empty = records.length === 0;
  const groups = showBorrowers ? groupLendings(records) : [];

  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${copy.lending.title}, ${copy.lending.total} ${formatMoney(total)}`}
        onPress={() => router.push('/lending')}
        style={{
          minHeight: 44,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Text style={{ color: tokens.text }}>{copy.lending.title}</Text>
        <Money paise={total} />
      </Pressable>
      {empty ? (
        <Text variant="muted" style={{ marginTop: 8 }}>
          {copy.lending.empty}
        </Text>
      ) : null}

      {showBorrowers && groups.length > 0 ? (
        <View style={{ marginTop: 12 }}>
          <Text variant="muted" style={{ marginBottom: 6 }}>
            {'Borrower'}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            testID="lending-mini-list"
            contentContainerStyle={{ gap: 8 }}
          >
            {groups.map((group, index) => (
              <View
                key={group.borrowerName}
                testID={`lending-mini-${index}`}
                style={{
                  minWidth: 140,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: tokens.border,
                  backgroundColor: tokens.interactive,
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    gap: 12,
                  }}
                >
                  <Text style={{ color: tokens.text }}>{group.borrowerName}</Text>
                  <Text style={{ color: tokens.text }}>
                    {formatMoney(pendingPaise(group))}
                  </Text>
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      ) : null}
    </Card>
  );
}
