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
});
