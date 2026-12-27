import { useCallback, useState } from 'react';
import { Alert, View, Pressable, Image, ToastAndroid } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Screen, Text, Button, Card, copy } from '../../ui';
import { useTheme } from '../../ui/useTheme';
import { borderWidth, iconSize, layout, radii, spacing, typeScale } from '../../ui/theme';
import { loadAll, removeOne, type PendingItem } from '../../data/pendingItems';
import { groupByCapturedDate } from './groupByCapturedDate';

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

function formatGroupDate(date: Date): string {
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function PendingGrid() {
  const [items, setItems] = useState<PendingItem[] | null>(null);
  const { tokens } = useTheme();
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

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

  const allSelected =
    !!items && items.length > 0 && items.every((i) => selectedIds.includes(i.id));

  const enterSelection = (id: string) => {
    setSelecting(true);
    setSelectedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleCancelSelection = () => {
    setSelecting(false);
    setSelectedIds([]);
  };

  const handleToggleSelectAll = () => {
    if (!items) return;
    setSelectedIds(allSelected ? [] : items.map((i) => i.id));
  };

  const handleSelectAllFromHeader = () => {
    if (!items) return;
    setSelecting(true);
    setSelectedIds(items.map((i) => i.id));
  };

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    const ids = [...selectedIds];
    Alert.alert(
      copy.pending.deleteSelectedConfirm(ids.length),
      undefined,
      [
        { text: copy.pending.deleteReceiptCancel, style: 'cancel' },
        {
          text: copy.delete,
          style: 'destructive',
          onPress: async () => {
            try {
              for (const id of ids) {
                await removeOne(id);
              }
              setItems(await loadAll());
            } catch {
              ToastAndroid.show('Delete failed', ToastAndroid.SHORT);
            } finally {
              setSelecting(false);
              setSelectedIds([]);
            }
          },
        },
      ],
    );
  };

  if (items === null) {
    return (
      <Screen>
        <Text>{copy.pending.loading}</Text>
      </Screen>
    );
  }

  if (items.length === 0) {
    return (
      <Screen>
        <Text>{copy.pending.empty}</Text>
        <View style={{ marginTop: spacing.lg }}>
          <Button onPress={goBack}>{copy.pending.back}</Button>
        </View>
      </Screen>
    );
  }

  const groups = groupByCapturedDate(items);

  return (
    <Screen>
      {selecting ? (
        <Card style={{ marginBottom: spacing.md }}>
          <Text>{copy.pending.selectedCount(selectedIds.length)}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm }}>
            <Button
              variant="secondary"
              onPress={handleToggleSelectAll}
            >
              {allSelected ? copy.pending.deselectAll : copy.pending.selectAll}
            </Button>
            <Button
              variant="secondary"
              onPress={handleCancelSelection}
            >
              {copy.pending.cancelSelection}
            </Button>
            <Button
              variant="danger"
              disabled={selectedIds.length === 0}
              onPress={handleDeleteSelected}
            >
              {copy.pending.deleteSelected}
            </Button>
          </View>
        </Card>
      ) : (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: spacing.sm,
            marginBottom: spacing.md,
          }}
        >
          <Button
            variant="secondary"
            onPress={goBack}
            icon={<ArrowLeft size={iconSize.lg} color={tokens.text} />}
            style={{ minHeight: layout.minTarget }}
          >
            {copy.pending.back}
          </Button>
          <Text
            style={{
              fontFamily: tokens.fontHeading,
              fontSize: typeScale.titleMd.fontSize,
              lineHeight: typeScale.titleMd.lineHeight,
              flexShrink: 1,
            }}
          >
            {copy.pending.count(items.length)}
          </Text>
          <Button
            variant="secondary"
            onPress={handleSelectAllFromHeader}
            style={{ minHeight: layout.minTarget }}
          >
            {copy.pending.selectAll}
          </Button>
        </View>
      )}
      {groups.map((group) => (
        <View key={group.key} style={{ marginTop: spacing.lg }}>
          <Text variant="muted" style={{ marginBottom: spacing.sm }}>
            {formatGroupDate(group.date)}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {group.items.map((item) => {
              const isSelected = selecting && selectedIds.includes(item.id);
              const selectionNumber = selecting
                ? selectedIds.indexOf(item.id) + 1
                : 0;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    if (selecting) toggleSelected(item.id);
                    else router.push(`/pending/card/${item.id}`);
                  }}
                  onLongPress={() => enterSelection(item.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${copy.pending.thumbnail}${
                    selectionNumber > 0 ? `, selected ${selectionNumber}` : ''
                  }`}
                  style={{
                    width: '31.5%',
                    aspectRatio: 1,
                    borderRadius: radii.sm,
                    overflow: 'hidden',
                    backgroundColor: tokens.surfaceLow,
                    borderWidth: borderWidth.thick,
                    borderColor: isSelected ? tokens.primary : tokens.border,
                  }}
                >
                  <Image
                    source={{ uri: item.imagePath }}
                    style={{ width: '100%', height: '100%' }}
                  />
                  {selectionNumber > 0 && (
                    <View
                      style={{
                        position: 'absolute',
                        top: spacing.xs,
                        left: spacing.xs,
                        minWidth: iconSize.md,
                        height: iconSize.md,
                        borderRadius: radii.full,
                        paddingHorizontal: spacing.xs,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: tokens.primary,
                        borderWidth: borderWidth.thick,
                        borderColor: tokens.border,
                      }}
                    >
                      <Text
                        style={{
                          color: tokens.onPrimary,
                          fontFamily: tokens.fontNumeric,
                          fontSize: typeScale.labelSm.fontSize,
                          lineHeight: typeScale.labelSm.lineHeight,
                        }}
                      >
                        {selectionNumber}
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </Screen>
  );
}
