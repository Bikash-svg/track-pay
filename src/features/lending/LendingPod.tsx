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
import { ArrowRight, Handshake } from 'lucide-react-native';
import { Card, Money, Text, copy, formatMoney } from '../../ui';
import { useTheme } from '../../ui/useTheme';
import { loadLendings, type LendingRecord } from '../../data/lending';
import { groupLendings, pendingPaise } from '../../domain/lending';
import { borderWidth, iconSize, layout, radii, spacing, typeScale } from '../../ui/theme';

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
          minHeight: layout.minTarget,
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: spacing.md,
        }}
      >
        <View
          style={{
            width: layout.avatar,
            height: layout.avatar,
            borderRadius: radii.sm,
            backgroundColor: tokens.accentPink,
            borderWidth: borderWidth.thick,
            borderColor: tokens.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Handshake size={iconSize.md} color={tokens.onAccent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontFamily: tokens.fontHeading,
              fontSize: typeScale.titleMd.fontSize,
              lineHeight: typeScale.titleMd.lineHeight,
            }}
          >
            {copy.lending.title}
          </Text>
          <Text variant="muted">
            {empty ? copy.lending.empty : copy.borrowersPending(records.length)}
          </Text>
        </View>
        <Money
          paise={total}
          style={{
            fontFamily: tokens.fontNumeric,
            fontSize: typeScale.monoMd.fontSize,
            lineHeight: typeScale.monoMd.lineHeight,
            flexShrink: 1,
          }}
        />
        <ArrowRight size={iconSize.md} color={tokens.text} />
      </Pressable>

      {showBorrowers && groups.length > 0 ? (
        <View style={{ marginTop: spacing.md }}>
          <Text variant="muted" style={{ marginBottom: spacing.xs }}>
            {'Borrower'}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            testID="lending-mini-list"
            contentContainerStyle={{ gap: spacing.sm }}
          >
            {groups.map((group, index) => (
              <View
                key={group.borrowerName}
                testID={`lending-mini-${index}`}
                style={{
                  borderRadius: radii.md,
                  borderWidth: borderWidth.thick,
                  borderColor: tokens.border,
                  backgroundColor: tokens.surfaceLow,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.sm,
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    gap: spacing.md,
                  }}
                >
                  <Text style={{ color: tokens.text }}>{group.borrowerName}</Text>
                  <Text style={{ color: tokens.text, fontFamily: tokens.fontNumeric }}>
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
