import type { LendingRecord } from '../../data/lending';
import {
  pendingPaise,
  progressFraction,
  validateRepayment,
  groupLendings,
} from '../lending';

function makeRecord(overrides: Partial<LendingRecord> = {}): LendingRecord {
  return {
    id: 'l1',
    borrowerName: 'Asha',
    amountPaise: 10000,
    repaidPaise: 0,
    note: null,
    createdAt: 1,
    updatedAt: 1,
    lentAt: 1,
    ...overrides,
  };
}

describe('lending domain', () => {
  describe('pendingPaise', () => {
    it('returns the full amount when nothing is repaid', () => {
      expect(pendingPaise(makeRecord())).toBe(10000);
    });

    it('returns the remainder after a partial repayment', () => {
      expect(pendingPaise(makeRecord({ repaidPaise: 4000 }))).toBe(6000);
    });

    it('returns 0 when fully repaid', () => {
      expect(pendingPaise(makeRecord({ repaidPaise: 10000 }))).toBe(0);
    });

    it('clamps to 0 when over-repaid', () => {
      expect(pendingPaise(makeRecord({ repaidPaise: 12000 }))).toBe(0);
    });
  });

  describe('progressFraction', () => {
    it('is 0 when nothing is repaid', () => {
      expect(progressFraction(makeRecord())).toBe(0);
    });

    it('is the repaid/total ratio for a partial repayment', () => {
      expect(progressFraction(makeRecord({ repaidPaise: 4000 }))).toBe(0.4);
    });

    it('is 1 when fully repaid', () => {
      expect(progressFraction(makeRecord({ repaidPaise: 10000 }))).toBe(1);
    });

    it('is 0 when amountPaise is 0 or negative', () => {
      expect(progressFraction(makeRecord({ amountPaise: 0, repaidPaise: 0 }))).toBe(0);
      expect(progressFraction(makeRecord({ amountPaise: -100, repaidPaise: 0 }))).toBe(0);
    });
  });

  describe('validateRepayment', () => {
    it('rejects zero', () => {
      const result = validateRepayment(makeRecord(), 0);
      expect(result.ok).toBe(false);
      expect(result.error).toBeTruthy();
    });

    it('rejects a negative amount', () => {
      expect(validateRepayment(makeRecord(), -500).ok).toBe(false);
    });

    it('rejects an amount greater than pending', () => {
      expect(validateRepayment(makeRecord({ repaidPaise: 4000 }), 6001).ok).toBe(false);
    });

    it('accepts exactly the pending amount', () => {
      expect(validateRepayment(makeRecord({ repaidPaise: 4000 }), 6000).ok).toBe(true);
    });

    it('accepts a partial amount', () => {
      expect(validateRepayment(makeRecord(), 2500).ok).toBe(true);
    });
  });

  describe('groupLendings', () => {
    it('returns [] for empty input', () => {
      expect(groupLendings([])).toEqual([]);
    });

    it('merges names case-insensitively after trimming and sums their amounts', () => {
      const records = [
        makeRecord({
          id: 'a',
          borrowerName: 'Test Borrower',
          amountPaise: 10000,
          repaidPaise: 1000,
        }),
        makeRecord({
          id: 'b',
          borrowerName: ' test borrower ',
          amountPaise: 5000,
          repaidPaise: 500,
        }),
      ];

      const groups = groupLendings(records);

      expect(groups).toHaveLength(1);
      expect(groups[0].borrowerName).toBe('Test Borrower');
      expect(groups[0].amountPaise).toBe(15000);
      expect(groups[0].repaidPaise).toBe(1500);
      expect(groups[0].records).toEqual(records);
    });

    it('keeps different names separate and preserves first-seen group order', () => {
      const records = [
        makeRecord({ id: 'a', borrowerName: 'Zoe', amountPaise: 100 }),
        makeRecord({ id: 'b', borrowerName: 'Asha', amountPaise: 200 }),
        makeRecord({ id: 'c', borrowerName: 'ZOE', amountPaise: 50 }),
      ];

      const groups = groupLendings(records);

      expect(groups.map((group) => group.borrowerName)).toEqual(['Zoe', 'Asha']);
      expect(groups[0].amountPaise).toBe(150);
      expect(groups[1].amountPaise).toBe(200);
    });

    it('works with pendingPaise and progressFraction on a group', () => {
      const [group] = groupLendings([
        makeRecord({
          id: 'a',
          borrowerName: 'Asha',
          amountPaise: 10000,
          repaidPaise: 5000,
        }),
        makeRecord({
          id: 'b',
          borrowerName: 'asha',
          amountPaise: 20000,
          repaidPaise: 5000,
        }),
      ]);

      expect(pendingPaise(group)).toBe(20000);
      expect(progressFraction(group)).toBeCloseTo(1 / 3);
    });
  });
});
