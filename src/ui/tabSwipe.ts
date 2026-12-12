// Step 9.2b — tab swipe order.
//
// Pure helper so the swipe order and the end behaviour are unit tested without
// a device or navigation. Paths match the expo-router routes in
// app/(tabs)/_layout.tsx: index `/`, analytics, history, settings.

export const TAB_ORDER = ['/', '/analytics', '/history', '/settings'] as const;

export type SwipeDirection = 'next' | 'previous';

// Returns the neighbouring tab, or the same path at either end: the default is
// to clamp, not to wrap around.
export function nextTab(path: string, direction: SwipeDirection): string {
  const index = (TAB_ORDER as readonly string[]).indexOf(path);
  if (index === -1) return path;

  const step = direction === 'next' ? 1 : -1;
  const target = index + step;
  if (target < 0 || target >= TAB_ORDER.length) return path;

  return TAB_ORDER[target];
}
