import { useCallback, useState } from 'react';
import { Image, Pressable, ScrollView, View, Alert, ToastAndroid, PermissionsAndroid, Platform } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { ScanLine } from 'lucide-react-native';
import { FolderCard, Text, Button, copy } from '../../ui';
import { useTheme } from '../../ui/useTheme';
import { loadAll, type PendingItem } from '../../data/pendingItems';
import { startBatch } from './scanEngine';
import { borderWidth, iconSize, layout, radii, spacing, typeScale } from '../../ui/theme';

const MAX_THUMBNAILS = 4;

export function PendingPod() {
  const [items, setItems] = useState<PendingItem[] | null>(null);
  const { tokens } = useTheme();
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });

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

  const unscannedItems = items.filter((i) => i.status === 'unscanned');
  const hasUnscanned = unscannedItems.length > 0;
  const scannedCount = items.filter(
    (i) => i.status === 'scanned' || i.status === 'verified',
  ).length;
  if (!hasUnscanned) {
    return (
      <FolderCard tabColor={tokens.accentAmber}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm }}>
          <Text
            style={{
              fontFamily: tokens.fontHeading,
              fontSize: typeScale.titleMd.fontSize,
              lineHeight: typeScale.titleMd.lineHeight,
              flexShrink: 1,
            }}
          >
            {copy.pending.title}
          </Text>
          <Button variant="text" onPress={() => router.push('/pending/verify')}>
            {copy.pending.verifyPending}
          </Button>
        </View>
        <Text variant="muted" style={{ marginTop: spacing.xs }}>
          {scannedCount === 0
            ? copy.pending.summaryEmpty
            : copy.pending.summaryCount(scannedCount)}
        </Text>
      </FolderCard>
    );
  }

  const preview = unscannedItems.slice(0, MAX_THUMBNAILS);
  const extra = unscannedItems.length - preview.length;

  async function requestNotificationPermission(): Promise<boolean> {
    if (Platform.OS !== 'android') return true;
    if (Platform.Version < 33) return true;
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

  const handleStartScan = async () => {
    await requestNotificationPermission();
    setScanning(true);
    setProgress({ current: 0, total: 0 });
    try {
      await startBatch((current, total) => {
        setProgress({ current, total });
      });
      // Reload grid after scan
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

  return (
    <FolderCard tabColor={tokens.accentAmber}>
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
            accessibilityLabel={copy.pending.count(unscannedItems.length)}
          >
            <Text
              style={{
                color: tokens.onAccent,
                fontFamily: tokens.fontNumeric,
                fontSize: typeScale.monoSm.fontSize,
                lineHeight: typeScale.monoSm.lineHeight,
              }}
            >
              {unscannedItems.length}
            </Text>
          </View>
        </View>
        <Button variant="text" onPress={() => router.push('/pending/verify')}>
          {copy.pending.verifyPending}
        </Button>
      </View>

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

      <View style={{ marginTop: spacing.md }}>
        {scanning ? (
          <View style={{ gap: spacing.sm }}>
            <Text {...{ accessibilityLiveRegion: 'polite' }}>
              {`Scanning ${progress.current}/${progress.total}…`}
            </Text>
            {progress.total > 0 && (
              <View
                style={{
                  height: 16,
                  backgroundColor: tokens.surfaceLow,
                  borderRadius: radii.full,
                  borderWidth: borderWidth.thick,
                  borderColor: tokens.border,
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    height: '100%',
                    borderRadius: radii.full,
                    backgroundColor: tokens.primary,
                    width: `${(progress.current / progress.total) * 100}%`,
                  }}
                />
              </View>
            )}
          </View>
        ) : (
          <Button
            disabled={!hasUnscanned || scanning}
            onPress={handleStartScan}
            icon={<ScanLine size={iconSize.md} color={tokens.onPrimary} />}
            style={{ minHeight: 44 }}
          >
            {copy.pending.startScanning}
          </Button>
        )}
      </View>
    </FolderCard>
  );
}
