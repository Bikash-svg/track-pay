import { useCallback, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { FolderCard, Text, Button, copy } from '../../ui';
import { useTheme } from '../../ui/useTheme';
import { loadAll, type PendingItem } from '../../data/pendingItems';
import { borderWidth, layout, radii, spacing, typeScale } from '../../ui/theme';

const MAX_THUMBNAILS = 4;

export function PendingPod() {
  const [items, setItems] = useState<PendingItem[] | null>(null);
  const { tokens } = useTheme();

  const reload = useCallback(() => {
    let cancelled = false;
    void loadAll()
      .then((rows) => {
        if (!cancelled) setItems(rows);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useFocusEffect(reload);

  if (items === null) return null;

  const preview = items.slice(0, MAX_THUMBNAILS);
  const extra = items.length - preview.length;

  return (
    <FolderCard tabColor={tokens.accentAmber}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: spacing.sm,
          marginBottom: spacing.md,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 }}>
          <Text
            style={{
              fontFamily: tokens.fontHeading,
              fontSize: typeScale.titleMd.fontSize,
              lineHeight: typeScale.titleMd.lineHeight,
            }}
          >
            {copy.pending.title}
          </Text>
          <View
            style={{
              minWidth: 28,
              minHeight: 24,
              paddingHorizontal: spacing.sm,
              borderRadius: radii.full,
              backgroundColor: tokens.accentAmber,
              borderColor: tokens.border,
              borderWidth: borderWidth.thick,
              alignItems: 'center',
              justifyContent: 'center',
            }}
            accessibilityLabel={copy.pending.count(items.length)}
          >
            <Text
              style={{
                color: tokens.onAccent,
                fontFamily: tokens.fontNumeric,
                fontSize: typeScale.monoSm.fontSize,
                lineHeight: typeScale.monoSm.lineHeight,
              }}
            >
              {items.length}
            </Text>
          </View>
        </View>
        <Button variant="text" onPress={() => router.push('/pending/verify')}>
          {copy.pending.verifyPending}
        </Button>
      </View>

      {preview.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
          {preview.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => router.push(`/pending/card/${item.id}`)}
              accessibilityRole="button"
              accessibilityLabel={copy.pending.thumbnail}
            >
              <Image
                source={{ uri: item.imagePath }}
                style={{
                  width: layout.thumbnail,
                  height: layout.thumbnail,
                  borderRadius: radii.sm,
                  borderWidth: borderWidth.thick,
                  borderColor: tokens.border,
                  backgroundColor: tokens.surfaceLow,
                }}
              />
            </Pressable>
          ))}
          {extra > 0 && (
            <View
              style={{
                width: layout.thumbnail,
                height: layout.thumbnail,
                borderRadius: radii.sm,
                borderWidth: borderWidth.thick,
                borderColor: tokens.border,
                backgroundColor: tokens.surfaceLow,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Text>{`+${extra}`}</Text>
            </View>
          )}
        </ScrollView>
      )}
    </FolderCard>
  );
}
