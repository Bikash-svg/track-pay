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

import { validateRepayment } from '../domain/lending';

export interface LendingRecord {
  id: string;
  borrowerName: string;
  amountPaise: number;   // total lent
  repaidPaise: number;   // amount the borrower has already returned
  note: string | null;
  createdAt: number;     // epoch ms
  updatedAt: number;     // epoch ms
}

export interface LendingInput {
  borrowerName: string;
  amountPaise: number;
  note?: string | null;
}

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
    return Array.isArray(parsed) ? (parsed as LendingRecord[]) : [];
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
    note: input.note ?? null,
    createdAt: now,
    updatedAt: now,
  };
  const all = await loadLendings();
  all.push(record);
  await saveAll(all);
  return record;
}

export async function updateLending(
  id: string,
  patch: Partial<Omit<LendingRecord, 'id' | 'createdAt' | 'updatedAt'>>,
): Promise<LendingRecord | null> {
  const all = await loadLendings();
  const index = all.findIndex((r) => r.id === id);
  if (index < 0) return null;
  const updated: LendingRecord = {
    ...all[index],
    ...patch,
    id: all[index].id,
    createdAt: all[index].createdAt,
    updatedAt: Date.now(),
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
): Promise<LendingRecord | null> {
  const all = await loadLendings();
  const index = all.findIndex((r) => r.id === id);
  if (index < 0) return null;
  const record = all[index];
  if (!validateRepayment(record, amountPaise).ok) return null;
  const updated: LendingRecord = {
    ...record,
    repaidPaise: record.repaidPaise + amountPaise,
    updatedAt: Date.now(),
  };
  all[index] = updated;
  await saveAll(all);
  return updated;
}
