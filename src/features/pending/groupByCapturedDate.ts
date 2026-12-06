import type { PendingItem } from '../../data/pendingItems';

export type PendingDateGroup = {
  /** Local calendar day, formatted as YYYY-MM-DD. */
  readonly key: string;
  /** Midnight local time of that day. */
  readonly date: Date;
  /** Items captured that day, in their original order. */
  readonly items: PendingItem[];
};

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Groups by the local calendar day of capturedAt (when the screenshot was
// added), newest day first. Pure: no React, storage, logging or Date.now().
export function groupByCapturedDate(
  items: readonly PendingItem[],
): PendingDateGroup[] {
  const groups = new Map<string, PendingDateGroup>();
  for (const item of items) {
    const captured = new Date(item.capturedAt);
    const key = localDateKey(captured);
    let group = groups.get(key);
    if (!group) {
      group = {
        key,
        date: new Date(
          captured.getFullYear(),
          captured.getMonth(),
          captured.getDate(),
        ),
        items: [],
      };
      groups.set(key, group);
    }
    group.items.push(item);
  }
  return [...groups.values()].sort((a, b) =>
    a.key < b.key ? 1 : a.key > b.key ? -1 : 0,
  );
}
