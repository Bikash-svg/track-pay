import { groupLendingsByMonth } from '../groupLendingsByMonth';
import type { LendingRecord } from '../../../data/lending';

function makeLending(overrides: Partial<LendingRecord> = {}): LendingRecord {
  const lentAt = new Date(2026, 9, 8, 10, 0).getTime();
  return {
    id: 'l-1',
    borrowerName: 'Asha',
    amountPaise: 50000,
    repaidPaise: 0,
    lentAt,
    note: null,
    createdAt: lentAt,
    updatedAt: lentAt,
    ...overrides,
  };
}

describe('groupLendingsByMonth', () => {
  it('returns no groups for no records', () => {
    expect(groupLendingsByMonth([])).toEqual([]);
  });

  it('groups by the local calendar month and returns newest first', () => {
    const september = makeLending({
      id: 'l-sep',
      borrowerName: 'Ravi',
      lentAt: new Date(2026, 8, 20, 10, 0).getTime(),
    });
    const october = makeLending({
      id: 'l-oct',
      borrowerName: 'Asha',
      lentAt: new Date(2026, 9, 8, 10, 0).getTime(),
    });
    const previousYear = makeLending({
      id: 'l-old',
      borrowerName: 'Meera',
      lentAt: new Date(2025, 11, 31, 23, 0).getTime(),
    });

    const groups = groupLendingsByMonth([september, october, previousYear]);

    expect(groups.map((g) => `${g.year}-${g.month}`)).toEqual([
      '2026-9',
      '2026-8',
      '2025-11',
    ]);
    expect(groups[0].lendings).toEqual([october]);
    expect(groups[1].lendings).toEqual([september]);
    expect(groups[2].lendings).toEqual([previousYear]);
  });

  it('keeps input order inside a month group', () => {
    const first = makeLending({ id: 'l-1', borrowerName: 'Asha' });
    const second = makeLending({ id: 'l-2', borrowerName: 'Ravi' });
    const third = makeLending({ id: 'l-3', borrowerName: 'Meera' });

    const groups = groupLendingsByMonth([first, second, third]);

    expect(groups).toHaveLength(1);
    expect(groups[0].lendings).toEqual([first, second, third]);
  });
});
