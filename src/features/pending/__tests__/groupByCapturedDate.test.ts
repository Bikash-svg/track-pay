import type { PendingItem } from '../../../data/pendingItems';
import { groupByCapturedDate } from '../groupByCapturedDate';

function item(id: string, capturedAt: number): PendingItem {
  return {
    id,
    imagePath: `file:///${id}.jpg`,
    originalName: null,
    capturedAt,
    status: 'unscanned',
    scanResult: null,
    error: null,
    paymentId: null,
  };
}

function localTime(
  year: number,
  monthIndex: number,
  day: number,
  hours = 12,
  minutes = 0,
): number {
  return new Date(year, monthIndex, day, hours, minutes).getTime();
}

describe('groupByCapturedDate', () => {
  it('splits two different dates into two groups, newest first', () => {
    const older = item('older', localTime(2026, 11, 1));
    const newer = item('newer', localTime(2026, 11, 3));

    const groups = groupByCapturedDate([older, newer]);

    expect(groups.map((g) => g.key)).toEqual(['2026-12-03', '2026-12-01']);
    expect(groups[0].items.map((i) => i.id)).toEqual(['newer']);
    expect(groups[1].items.map((i) => i.id)).toEqual(['older']);
  });

  it('keeps items captured on the same date in one group in input order', () => {
    const first = item('a', localTime(2026, 11, 3, 8));
    const second = item('b', localTime(2026, 11, 3, 20));
    const third = item('c', localTime(2026, 11, 3, 12));

    const groups = groupByCapturedDate([first, second, third]);

    expect(groups).toHaveLength(1);
    expect(groups[0].key).toBe('2026-12-03');
    expect(groups[0].items.map((i) => i.id)).toEqual(['a', 'b', 'c']);
  });

  it('returns an empty array for no items', () => {
    expect(groupByCapturedDate([])).toEqual([]);
  });

  it('separates dates across a month and year boundary, newest first', () => {
    const newYearsEve = item('eve', localTime(2026, 11, 31, 23, 30));
    const newYearsDay = item('day', localTime(2027, 0, 1, 0, 30));

    const groups = groupByCapturedDate([newYearsEve, newYearsDay]);

    expect(groups.map((g) => g.key)).toEqual(['2027-01-01', '2026-12-31']);
    expect(groups[0].items.map((i) => i.id)).toEqual(['day']);
    expect(groups[1].items.map((i) => i.id)).toEqual(['eve']);
  });

  it('uses the local calendar day for a time just after local midnight', () => {
    const justAfterMidnight = item('late', localTime(2026, 0, 1, 0, 30));

    const groups = groupByCapturedDate([justAfterMidnight]);

    expect(groups).toHaveLength(1);
    expect(groups[0].key).toBe('2026-01-01');
    expect(groups[0].date.getFullYear()).toBe(2026);
    expect(groups[0].date.getMonth()).toBe(0);
    expect(groups[0].date.getDate()).toBe(1);
    expect(groups[0].date.getHours()).toBe(0);
  });
});
