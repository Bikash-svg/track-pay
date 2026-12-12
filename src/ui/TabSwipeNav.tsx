// Step 9.2b — edge-only swipe navigation between the four tabs.
//
// Two narrow strips at the left and right screen edges carry a pan gesture.
// The strips sit inside each tab screen (wired through Tabs' screenLayout), so
// the tab bar stays outside them and remains visible and tappable. Gestures
// only start inside a strip, so horizontal lists and vertical scrolling in the
// middle of a screen are untouched. Swiping left goes to the next tab, swiping
// right to the previous one; the ends clamp (no wrap).
import React, { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import { router, usePathname, type Href } from 'expo-router';
import { nextTab, type SwipeDirection } from './tabSwipe';

// Wide enough to catch a deliberate edge swipe, narrow enough to leave the
// rest of the screen alone.
const EDGE_WIDTH = 24;
const SWIPE_THRESHOLD = 40;

function directionFrom(
  translationX: number,
  translationY: number,
): SwipeDirection | null {
  if (Math.abs(translationX) <= Math.abs(translationY)) return null;
  if (translationX <= -SWIPE_THRESHOLD) return 'next';
  if (translationX >= SWIPE_THRESHOLD) return 'previous';
  return null;
}

interface EdgeZoneProps {
  readonly side: 'left' | 'right';
  readonly onSwipe: (direction: SwipeDirection) => void;
}

function EdgeZone({ side, onSwipe }: EdgeZoneProps) {
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-16, 16])
        .failOffsetY([-24, 24])
        .onEnd((event) => {
          const direction = directionFrom(
            event.translationX,
            event.translationY,
          );
          if (direction) onSwipe(direction);
        })
        // Reanimated is installed, so callbacks default to the UI thread; this
        // one calls expo-router, which must run on the JS thread.
        .runOnJS(true),
    [onSwipe],
  );

  return (
    <GestureDetector gesture={pan}>
      <View
        testID={`tab-swipe-${side}-edge`}
        style={[styles.edge, side === 'left' ? styles.left : styles.right]}
      />
    </GestureDetector>
  );
}

export function TabSwipeNav({
  children,
}: {
  readonly children?: React.ReactNode;
}) {
  const pathname = usePathname();

  const handleSwipe = useCallback(
    (direction: SwipeDirection) => {
      const target = nextTab(pathname, direction);
      if (target !== pathname) router.navigate(target as Href);
    },
    [pathname],
  );

  return (
    // The app root has no GestureHandlerRootView; nesting one here is
    // supported and keeps the change inside this step's files.
    <GestureHandlerRootView style={styles.root}>
      <View style={styles.root}>
        {children}
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          <EdgeZone side="left" onSwipe={handleSwipe} />
          <EdgeZone side="right" onSwipe={handleSwipe} />
        </View>
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  edge: { position: 'absolute', top: 0, bottom: 0, width: EDGE_WIDTH },
  left: { left: 0 },
  right: { right: 0 },
});
