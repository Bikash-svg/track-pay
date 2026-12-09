import type { LendingRecord } from '../../data/lending';
import { pendingPaise, progressFraction, validateRepayment } from '../lending';

function makeRecord(overrides: Partial<LendingRecord> = {}): LendingRecord {
  return {
    id: 'l1',
    borrowerName: 'Asha',
    amountPaise: 10000,
    repaidPaise: 0,
    note: null,
    createdAt: 1,
    updatedAt: 1,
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
});
