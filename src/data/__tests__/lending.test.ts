import {
  setStorage,
  loadLendings,
  addLending,
  updateLending,
  deleteLending,
  recordRepayment,
} from '../lending';

const LENDING_KEY = 'trackpay:lending.v1';

function makeStorage(initial: Record<string, string> = {}) {
  const store: Record<string, string> = { ...initial };
  return {
    store,
    getItem: async (key: string) => store[key] ?? null,
    setItem: async (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: async (key: string) => {
      delete store[key];
    },
  };
}

beforeEach(() => {
  setStorage(makeStorage());
});

describe('lending store', () => {
  it('round-trips a lending record', async () => {
    const created = await addLending({
      borrowerName: 'Asha',
      amountPaise: 50000,
      note: 'Dinner',
    });

    expect(created.id).toBeTruthy();
    expect(created.borrowerName).toBe('Asha');
    expect(created.amountPaise).toBe(50000);
    expect(created.repaidPaise).toBe(0);
    expect(created.note).toBe('Dinner');

    const all = await loadLendings();
    expect(all).toHaveLength(1);
    expect(all[0]).toEqual(created);
  });

  it('persists lentAt from the input and defaults it to now', async () => {
    const explicit = await addLending({
      borrowerName: 'Asha',
      amountPaise: 50000,
      lentAt: 1700000000000,
    });
    expect(explicit.lentAt).toBe(1700000000000);
    expect((await loadLendings())[0].lentAt).toBe(1700000000000);

    const before = Date.now();
    const fallback = await addLending({ borrowerName: 'Ravi', amountPaise: 100 });
    const after = Date.now();
    expect(fallback.lentAt).toBeGreaterThanOrEqual(before);
    expect(fallback.lentAt).toBeLessThanOrEqual(after);

    const explicitNull = await addLending({
      borrowerName: 'Zoe',
      amountPaise: 100,
      lentAt: null,
    });
    expect(explicitNull.lentAt).toBeGreaterThanOrEqual(before);
  });

  it('normalizes old records without lentAt to createdAt on load', async () => {
    setStorage(
      makeStorage({
        [LENDING_KEY]: JSON.stringify([
          {
            id: 'old',
            borrowerName: 'Asha',
            amountPaise: 50000,
            repaidPaise: 1000,
            note: null,
            createdAt: 1234,
            updatedAt: 5678,
          },
          {
            id: 'new',
            borrowerName: 'Ravi',
            amountPaise: 100,
            repaidPaise: 0,
            note: null,
            lentAt: 4321,
            createdAt: 9999,
            updatedAt: 9999,
          },
        ]),
      }),
    );

    const all = await loadLendings();
    expect(all[0].lentAt).toBe(1234);
    expect(all[1].lentAt).toBe(4321);
    expect(all[0].repayments).toEqual([]);
    expect(all[1].repayments).toEqual([]);
  });

  it('updateLending can change lentAt but never repaidPaise', async () => {
    const created = await addLending({
      borrowerName: 'Asha',
      amountPaise: 10000,
      lentAt: 111,
    });
    await recordRepayment(created.id, 2500);

    const updated = await updateLending(created.id, {
      borrowerName: 'Ravi',
      amountPaise: 12000,
      lentAt: 222,
      note: 'Edited',
    });
    expect(updated?.borrowerName).toBe('Ravi');
    expect(updated?.amountPaise).toBe(12000);
    expect(updated?.lentAt).toBe(222);
    expect(updated?.note).toBe('Edited');
    expect(updated?.repaidPaise).toBe(2500);

    // A patch that tries to sneak repaidPaise through is ignored.
    const hacked = await updateLending(created.id, { repaidPaise: 0 } as any);
    expect(hacked?.repaidPaise).toBe(2500);
  });

  it('returns [] for invalid JSON and for missing data', async () => {
    setStorage(makeStorage({ [LENDING_KEY]: '{not valid json' }));
    expect(await loadLendings()).toEqual([]);

    setStorage(makeStorage({ [LENDING_KEY]: JSON.stringify({ nope: true }) }));
    expect(await loadLendings()).toEqual([]);

    setStorage(makeStorage());
    expect(await loadLendings()).toEqual([]);
  });

  it('updates and deletes a record, persisting each change', async () => {
    const created = await addLending({ borrowerName: 'Asha', amountPaise: 50000 });

    const updated = await updateLending(created.id, {
      borrowerName: 'Ravi',
      amountPaise: 60000,
    });
    expect(updated?.borrowerName).toBe('Ravi');
    expect(updated?.amountPaise).toBe(60000);
    const afterUpdate = await loadLendings();
    expect(afterUpdate[0].borrowerName).toBe('Ravi');

    await deleteLending(created.id);
    expect(await loadLendings()).toEqual([]);

    // Unknown ids are safe no-ops.
    expect(await updateLending('missing', { note: 'x' })).toBeNull();
    await expect(deleteLending('missing')).resolves.toBeUndefined();
  });

  it('recordRepayment rejects zero, negative and over-pending amounts', async () => {
    const created = await addLending({ borrowerName: 'Asha', amountPaise: 10000 });

    expect(await recordRepayment(created.id, 0)).toBeNull();
    expect(await recordRepayment(created.id, -500)).toBeNull();
    expect(await recordRepayment(created.id, 10001)).toBeNull();

    const all = await loadLendings();
    expect(all[0].repaidPaise).toBe(0);
  });

  it('recordRepayment accumulates partial repayments up to the pending amount', async () => {
    const created = await addLending({ borrowerName: 'Asha', amountPaise: 10000 });

    const first = await recordRepayment(created.id, 3000);
    expect(first?.repaidPaise).toBe(3000);

    const second = await recordRepayment(created.id, 2000);
    expect(second?.repaidPaise).toBe(5000);

    const final = await recordRepayment(created.id, 5000);
    expect(final?.repaidPaise).toBe(10000);

    // Nothing is pending now, so any further repayment is rejected.
    expect(await recordRepayment(created.id, 1)).toBeNull();

    const persisted = await loadLendings();
    expect(persisted[0].repaidPaise).toBe(10000);
  });

  it('recordRepayment returns null for an unknown id', async () => {
    expect(await recordRepayment('missing', 100)).toBeNull();
  });

  it('recordRepayment appends dated RepaymentEntry rows with optional note and persists them', async () => {
    const created = await addLending({ borrowerName: 'Rohan Mehta', amountPaise: 10000 });
    expect(created.repayments).toEqual([]);

    const before = Date.now();
    const first = await recordRepayment(created.id, 2500, 'Dinner split');
    const after = Date.now();
    expect(first?.repaidPaise).toBe(2500);
    expect(first?.repayments).toHaveLength(1);
    const entry = first!.repayments![0];
    expect(entry.id).toBeTruthy();
    expect(entry.amountPaise).toBe(2500);
    expect(entry.repaidAt).toBeGreaterThanOrEqual(before);
    expect(entry.repaidAt).toBeLessThanOrEqual(after);
    expect(entry.note).toBe('Dinner split');

    const second = await recordRepayment(created.id, 1000);
    expect(second?.repaidPaise).toBe(3500);
    expect(second?.repayments).toHaveLength(2);
    expect(second?.repayments![1].amountPaise).toBe(1000);
    expect(second?.repayments![1].note).toBeNull();

    const reloaded = await loadLendings();
    expect(reloaded[0].repayments).toEqual(second?.repayments);

    // Editing the loan preserves its stored repayment log.
    const edited = await updateLending(created.id, { borrowerName: 'Rohan M' });
    expect(edited?.repayments).toHaveLength(2);
    expect((await loadLendings())[0].repayments).toHaveLength(2);
  });

  it('recordRepayment rejections do not append entries', async () => {
    const created = await addLending({ borrowerName: 'Asha', amountPaise: 10000 });
    await recordRepayment(created.id, 0);
    await recordRepayment(created.id, -5);
    await recordRepayment(created.id, 10001);
    const all = await loadLendings();
    expect(all[0].repayments).toEqual([]);
    expect(all[0].repaidPaise).toBe(0);
  });
});
