// Groups lending records into the History month sections, keyed by the local
// calendar month of `lentAt`. Mirrors groupByMonth: newest month first and the
// input order preserved inside each group. Pure TypeScript, no React.
import type { LendingRecord } from '../../data/lending';

export interface LendingMonthGroup {
  year: number;
  month: number;
  lendings: LendingRecord[];
}

export function groupLendingsByMonth(
  records: readonly LendingRecord[],
): LendingMonthGroup[] {
  const groups = new Map<string, LendingMonthGroup>();
  for (const record of records) {
    const date = new Date(record.lentAt);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    const existing = groups.get(key);
    if (existing) {
      existing.lendings.push(record);
    } else {
      groups.set(key, {
        year: date.getFullYear(),
        month: date.getMonth(),
        lendings: [record],
      });
    }
  }
  // Newest month first.
  return Array.from(groups.values()).sort((a, b) => {
    if (a.year !== b.year) return b.year - a.year;
    return b.month - a.month;
  });
}
