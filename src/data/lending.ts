// Lending store. The only file in src/data that manages lending records.
//
// A lending record is money the user gave to someone (the borrower) who owes
// it back. It is deliberately separate from payments: verifying a lending
// screenshot stores a lending record only, so spend, analytics, limits and
// PDF totals are untouched. Partial repayment, edit and delete are built on
// top of this store in Phase 8A.3.
//
// Nothing here touches React or the UI. See Phase 8A in
// ARCHITECTURE-BUILD-PLAN.md.

import { pendingPaise, validateRepayment } from '../domain/lending';
import { copy } from '../ui/copy';

export interface LendingRecord {
  id: string;
  borrowerName: string;
  amountPaise: number;   // total lent
  repaidPaise: number;   // amount the borrower has already returned
  lentAt: number;        // epoch ms: when the money was lent
  note: string | null;
  createdAt: number;     // epoch ms
  updatedAt: number;     // epoch ms
  repayments?: RepaymentEntry[];
}

export interface RepaymentEntry {
  id: string;
  amountPaise: number;
  repaidAt: number;
  note: string | null;
}

export interface LendingInput {
  borrowerName: string;
  amountPaise: number;
  lentAt?: number | null;
  note?: string | null;
}

/** Fields an edit may change. Repayment is owned by recordRepayment. */
export type LendingPatch = Partial<
  Pick<LendingRecord, 'borrowerName' | 'amountPaise' | 'lentAt' | 'note'>
>;

const LENDING_KEY = 'trackpay:lending.v1';

// ---------------------------------------------------------------------------
// Storage seam — same lazy-require pattern as src/data/settings.ts and
// src/data/pendingItems.ts. Tests inject an in-memory store through
// setStorage(), so jest never loads the native module.
// ---------------------------------------------------------------------------

export interface LendingStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

let client: LendingStorage | null = null;

export function setStorage(next: LendingStorage): void {
  client = next;
}

function storage(): LendingStorage {
  if (client) return client;
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require('@react-native-async-storage/async-storage') as {
    default: LendingStorage;
  };
  client = mod.default;
  return client;
}

function newId(): string {
  return String(Date.now()) + Math.random().toString(36).slice(2, 8);
}

// ---------------------------------------------------------------------------
// Public API. Every mutation persists before returning.
// ---------------------------------------------------------------------------

export async function loadLendings(): Promise<LendingRecord[]> {
  const raw = await storage().getItem(LENDING_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Additive normalization (no migration): records written before 8A.3 have
    // no lentAt, so they fall back to createdAt.
    return (parsed as Partial<LendingRecord>[]).map((record) => ({
      ...(record as LendingRecord),
      lentAt:
        typeof record.lentAt === 'number'
          ? record.lentAt
          : (record.createdAt ?? 0),
      repayments: Array.isArray(record.repayments) ? record.repayments : [],
    }));
  } catch {
    return [];
  }
}

async function saveAll(records: LendingRecord[]): Promise<void> {
  await storage().setItem(LENDING_KEY, JSON.stringify(records));
}

export async function addLending(input: LendingInput): Promise<LendingRecord> {
  const now = Date.now();
  const record: LendingRecord = {
    id: newId(),
    borrowerName: input.borrowerName,
    amountPaise: input.amountPaise,
    repaidPaise: 0,
    lentAt: input.lentAt ?? now,
    note: input.note ?? null,
    createdAt: now,
    updatedAt: now,
    repayments: [],
  };
  const all = await loadLendings();
  all.push(record);
  await saveAll(all);
  return record;
}

export async function updateLending(
  id: string,
  patch: LendingPatch,
): Promise<LendingRecord | null> {
  const all = await loadLendings();
  const index = all.findIndex((r) => r.id === id);
  if (index < 0) return null;
  const current = all[index];
  // Built field by field so a stray repaidPaise patch can never overwrite the
  // repayment total. recordRepayment is the only writer of repaidPaise.
  const updated: LendingRecord = {
    id: current.id,
    borrowerName: patch.borrowerName ?? current.borrowerName,
    amountPaise: patch.amountPaise ?? current.amountPaise,
    repaidPaise: current.repaidPaise,
    lentAt: patch.lentAt ?? current.lentAt,
    note: patch.note === undefined ? current.note : patch.note,
    createdAt: current.createdAt,
    updatedAt: Date.now(),
    repayments: current.repayments ?? [],
  };
  all[index] = updated;
  await saveAll(all);
  return updated;
}

export async function deleteLending(id: string): Promise<void> {
  const all = await loadLendings();
  const remaining = all.filter((r) => r.id !== id);
  if (remaining.length === all.length) return;
  await saveAll(remaining);
}

export async function recordRepayment(
  id: string,
  amountPaise: number,
  note?: string | null,
): Promise<LendingRecord | null> {
  const all = await loadLendings();
  const index = all.findIndex((r) => r.id === id);
  if (index < 0) return null;
  const record = all[index];
  if (!validateRepayment(record, amountPaise).ok) return null;
  const now = Date.now();
  const entry: RepaymentEntry = {
    id: newId(),
    amountPaise,
    repaidAt: now,
    note: note ?? null,
  };
  const updated: LendingRecord = {
    ...record,
    repaidPaise: record.repaidPaise + amountPaise,
    repayments: [...(record.repayments ?? []), entry],
    updatedAt: now,
  };
  all[index] = updated;
  await saveAll(all);
  return updated;
}

/**
 * Record one payment across a borrower's records using FIFO allocation: oldest
 * lentAt first, then createdAt, then stored order. Each touched record gets
 * the deducted amount as a dated RepaymentEntry; all updates persist in one
 * saveAll call. Throws with the shared invalid-repayment message when the
 * amount is not within (0, total pending].
 */
export async function recordBorrowerRepayment(
  records: readonly LendingRecord[],
  amountPaise: number,
  note?: string | null,
): Promise<void> {
  const totalPending = records.reduce(
    (sum, record) => sum + pendingPaise(record),
    0,
  );
  if (amountPaise <= 0 || amountPaise > totalPending) {
    throw new Error(copy.lending.repayInvalid);
  }

  const ordered = records
    .map((record, index) => ({ record, index }))
    .sort(
      (a, b) =>
        a.record.lentAt - b.record.lentAt ||
        a.record.createdAt - b.record.createdAt ||
        a.index - b.index,
    );

  const allocations = new Map<string, number>();
  let remaining = amountPaise;
  for (const { record } of ordered) {
    if (remaining <= 0) break;
    const pending = pendingPaise(record);
    if (pending <= 0) continue;
    const deduct = Math.min(pending, remaining);
    allocations.set(record.id, deduct);
    remaining -= deduct;
  }

  const all = await loadLendings();
  const now = Date.now();
  const updatedAll = all.map((record) => {
    const deduct = allocations.get(record.id);
    if (!deduct) return record;
    const entry: RepaymentEntry = {
      id: newId(),
      amountPaise: deduct,
      repaidAt: now,
      note: note ?? null,
    };
    return {
      ...record,
      repaidPaise: record.repaidPaise + deduct,
      repayments: [...(record.repayments ?? []), entry],
      updatedAt: now,
    };
  });
  await saveAll(updatedAll);
}
