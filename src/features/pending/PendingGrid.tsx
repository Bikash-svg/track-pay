import { useCallback, useState } from 'react';
import { PermissionsAndroid, Platform, Alert, View, Pressable, Image, ToastAndroid } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Screen, Text, Button, Chip, Card, copy } from '../../ui';
import { useTheme } from '../../ui/useTheme';
import { borderWidth, iconSize, layout, radii, spacing, typeScale } from '../../ui/theme';
import { loadAll, removeOne, type PendingItem } from '../../data/pendingItems';
import { badgeLabel } from './badgeLabel';
import { groupByCapturedDate } from './groupByCapturedDate';
import { startBatch, scanIds } from './scanEngine';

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

async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  if (Platform.Version < 33) return true; // Android < 13 doesn't need this
  const granted = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    {
      title: 'Notification permission',
      message: 'Track Pay needs notification permission to show scan progress.',
      buttonPositive: 'Allow',
      buttonNegative: 'Deny',
    }
  );
  return granted === PermissionsAndroid.RESULTS.GRANTED;
}

export function PendingGrid() {
  const [items, setItems] = useState<PendingItem[] | null>(null);
  const { tokens } = useTheme();
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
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

  const handleBack = () => {
    if (scanning) {
      Alert.alert('Scan in progress', 'Navigating away will pause the scan. Continue?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Leave', onPress: goBack },
      ]);
    } else {
      goBack();
    }
  };

  const hasUnscanned = items?.some((i) => i.status === 'unscanned') || false;
  const allSelected =
    !!items && items.length > 0 && items.every((i) => selectedIds.includes(i.id));
  const eligibleIds = selectedIds.filter(
    (id) => items?.find((i) => i.id === id)?.status === 'unscanned',
  );

  const handleStartScan = async () => {
    setScanning(true);
    setProgress({ current: 0, total: 0 });
    try {
      // Request notification permission (Android 13+ only; harmless on other platforms)
      await requestNotificationPermission();

      await startBatch((current, total) => {
        setProgress({ current, total });
      });
      // reload grid after scan
      const rows = await loadAll();
      setItems(rows);
      const scanned = rows.filter((i) => i.status === 'scanned').length;
      const errors = rows.filter((i) => i.status === 'error').length;
      ToastAndroid.show(`Scanned ${scanned}, ${errors} errors`, ToastAndroid.LONG);
    } catch (e) {
      ToastAndroid.show('Scan failed', ToastAndroid.SHORT);
    } finally {
      setScanning(false);
      setProgress({ current: 0, total: 0 });
    }
  };

  const enterSelection = (id: string) => {
    if (scanning) return;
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
    if (scanning || !items) return;
    setSelectedIds(allSelected ? [] : items.map((i) => i.id));
  };

  const handleSelectAllFromHeader = () => {
    if (scanning || !items) return;
    setSelecting(true);
    setSelectedIds(items.map((i) => i.id));
  };

  const handleScanSelected = async () => {
    if (scanning || eligibleIds.length === 0) return;
    const ids = [...eligibleIds];
    setScanning(true);
    setProgress({ current: 0, total: 0 });
    try {
      await requestNotificationPermission();
      await scanIds(ids, (current, total) => setProgress({ current, total }));
      const rows = await loadAll();
      setItems(rows);
      const scanned = rows.filter((i) => i.status === 'scanned').length;
      const errors = rows.filter((i) => i.status === 'error').length;
      ToastAndroid.show(`Scanned ${scanned}, ${errors} errors`, ToastAndroid.LONG);
    } catch {
      ToastAndroid.show('Scan failed', ToastAndroid.SHORT);
    } finally {
      setScanning(false);
      setProgress({ current: 0, total: 0 });
      setSelecting(false);
      setSelectedIds([]);
    }
  };

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0 || scanning) return;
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
              disabled={scanning}
              onPress={handleToggleSelectAll}
            >
              {allSelected ? copy.pending.deselectAll : copy.pending.selectAll}
            </Button>
            <Button
              variant="secondary"
              disabled={scanning || eligibleIds.length === 0}
              onPress={handleScanSelected}
            >
              {copy.pending.scanSelected}
            </Button>
            <Button
              variant="secondary"
              disabled={scanning}
              onPress={handleCancelSelection}
            >
              {copy.pending.cancelSelection}
            </Button>
            <Button
              variant="danger"
              disabled={selectedIds.length === 0 || scanning}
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
            onPress={handleBack}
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
            disabled={scanning}
            onPress={handleSelectAllFromHeader}
            style={{ minHeight: layout.minTarget }}
          >
            {copy.pending.selectAll}
          </Button>
        </View>
      )}
      {!selecting && (
        <Card style={{ marginBottom: spacing.md }}>
          <View style={{ gap: spacing.md }}>
            {scanning ? (
              <Text {...{ accessibilityLiveRegion: 'polite' }}>
                {`Scanning ${progress.current}/${progress.total}…`}
              </Text>
            ) : !hasUnscanned ? (
              <Text variant="muted">{copy.pending.allScanned}</Text>
            ) : (
              <Button disabled={!hasUnscanned} onPress={handleStartScan} style={{ minHeight: layout.minTarget }}>
                {copy.pending.startScanning}
              </Button>
            )}
          </View>
        </Card>
      )}
      {scanning && progress.total > 0 && (
        <View
          style={{
            height: layout.progressHeight,
            marginBottom: spacing.md,
            backgroundColor: tokens.surfaceLow,
            borderRadius: radii.full,
            borderWidth: borderWidth.thick,
            borderColor: tokens.border,
            overflow: 'hidden',
          }}
        >
          <View style={{
            height: '100%',
            borderRadius: radii.full,
            backgroundColor: tokens.primary,
            width: `${(progress.current / progress.total) * 100}%`,
          }} />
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
                  disabled={scanning}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${badgeLabel(item.status)} — ${copy.pending.thumbnail}${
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
                  <View style={{ position: 'absolute', bottom: spacing.xs, left: spacing.xs }}>
                    <Chip>{badgeLabel(item.status)}</Chip>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </Screen>
  );
}
