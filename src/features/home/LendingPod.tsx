// Home lending pod (Phase 8A.2). Shows the total still owed across every
// lending record and opens Analytics. Lending is separate from payment
// totals: this pod only reads src/data/lending.ts and never touches spend,
// analytics, limits or notifications.
//
// Owner-approved exception to the locked Home structure (D18): the pod sits
// directly above the History link.
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Card, Money, Text, copy, formatMoney } from '../../ui';
import { useTheme } from '../../ui/useTheme';
import { loadLendings, type LendingRecord } from '../../data/lending';
import { pendingPaise } from '../../domain/lending';

// A couple of older Home screen tests replace expo-router with a minimal mock
// that only provides `router`. In that environment there is no focus effect to
// subscribe to, so fall back to a no-op rather than crashing the screen. The
// real app always has the hook, so the pod reloads whenever Home gains focus.
const subscribeToFocus: (effect: () => void | (() => void)) => void =
  typeof useFocusEffect === 'function' ? useFocusEffect : () => {};

export function LendingPod() {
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

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${copy.lending.title}, ${copy.lending.total} ${formatMoney(total)}`}
      onPress={() => router.push('/analytics')}
      style={{ minHeight: 44 }}
    >
      <Card>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Text style={{ color: tokens.text }}>{copy.lending.title}</Text>
          <Money paise={total} />
        </View>
        {empty ? (
          <Text variant="muted" style={{ marginTop: 8 }}>
            {copy.lending.empty}
          </Text>
        ) : null}
      </Card>
    </Pressable>
  );
}
