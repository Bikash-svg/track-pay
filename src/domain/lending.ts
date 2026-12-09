// Lending math and repayment validation. Pure TypeScript: no React, no
// platform imports, no storage. The LendingRecord type itself lives in
// src/data/lending.ts; it is imported as a type only, so there is no
// runtime dependency (and no import cycle).
//
// Lending is money the user gave to someone (the borrower) who owes it
// back. See Phase 8A in ARCHITECTURE-BUILD-PLAN.md.

import type { LendingRecord } from '../data/lending';

/** The amount fields both a single record and a grouped row expose. */
export type LendingAmounts = Pick<LendingRecord, 'amountPaise' | 'repaidPaise'>;

/** One Analytics row: every lending record for the same borrower, summed. */
export interface LendingGroup {
  borrowerName: string; // first-seen spelling
  amountPaise: number; // sum
  repaidPaise: number; // sum
  records: LendingRecord[]; // members, in stored order
}

/** Amount still owed: never negative, even if a record was over-repaid. */
export function pendingPaise(record: LendingAmounts): number {
  return Math.max(0, record.amountPaise - record.repaidPaise);
}

/** Repaid share of the total, 0 when the total is zero or negative. */
export function progressFraction(record: LendingAmounts): number {
  if (record.amountPaise <= 0) return 0;
  return record.repaidPaise / record.amountPaise;
}

/**
 * Groups lending records by borrower for display. Names match after trimming
 * and lower-casing; the first-seen spelling is kept. Group order follows the
 * first occurrence, and members stay in stored order.
 */
export function groupLendings(records: readonly LendingRecord[]): LendingGroup[] {
  const groups: LendingGroup[] = [];
  const indexByKey = new Map<string, number>();

  for (const record of records) {
    const key = record.borrowerName.trim().toLowerCase();
    const existing = indexByKey.get(key);
    if (existing === undefined) {
      indexByKey.set(key, groups.length);
      groups.push({
        borrowerName: record.borrowerName,
        amountPaise: record.amountPaise,
        repaidPaise: record.repaidPaise,
        records: [record],
      });
    } else {
      const group = groups[existing];
      group.amountPaise += record.amountPaise;
      group.repaidPaise += record.repaidPaise;
      group.records.push(record);
    }
  }

  return groups;
}

/**
 * Checks a repayment against what is still pending. Rejects amounts that are
 * zero/negative or larger than pending; exactly the pending amount is allowed
 * (that settles the loan).
 */
export function validateRepayment(
  record: LendingRecord,
  amountPaise: number,
): { ok: boolean; error?: string } {
  if (amountPaise <= 0) {
    return { ok: false, error: 'Enter a repayment greater than ₹0' };
  }
  if (amountPaise > pendingPaise(record)) {
    return { ok: false, error: 'Repayment is more than the pending amount' };
  }
  return { ok: true };
}
