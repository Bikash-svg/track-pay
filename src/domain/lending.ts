// Lending math and repayment validation. Pure TypeScript: no React, no
// platform imports, no storage. The LendingRecord type itself lives in
// src/data/lending.ts; it is imported as a type only, so there is no
// runtime dependency (and no import cycle).
//
// Lending is money the user gave to someone (the borrower) who owes it
// back. See Phase 8A in ARCHITECTURE-BUILD-PLAN.md.

import type { LendingRecord } from '../data/lending';

/** Amount still owed: never negative, even if a record was over-repaid. */
export function pendingPaise(record: LendingRecord): number {
  return Math.max(0, record.amountPaise - record.repaidPaise);
}

/** Repaid share of the total, 0 when the total is zero or negative. */
export function progressFraction(record: LendingRecord): number {
  if (record.amountPaise <= 0) return 0;
  return record.repaidPaise / record.amountPaise;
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
