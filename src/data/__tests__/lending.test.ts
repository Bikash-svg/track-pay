import {
  setStorage,
  loadLendings,
  addLending,
  updateLending,
  deleteLending,
  recordRepayment,
  recordBorrowerRepayment,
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

  it('recordBorrowerRepayment allocates FIFO across the ₹500 / ₹1,000 / ₹1,500 example', async () => {
    const may02 = new Date(2026, 4, 2).getTime();
    const may06 = new Date(2026, 4, 6).getTime();
    const may11 = new Date(2026, 4, 11).getTime();
    await addLending({ borrowerName: 'Rohan', amountPaise: 50000, lentAt: may02 });
    await addLending({ borrowerName: 'Rohan', amountPaise: 100000, lentAt: may06 });
    await addLending({ borrowerName: 'Rohan', amountPaise: 150000, lentAt: may11 });
    await addLending({ borrowerName: 'Other', amountPaise: 90000, lentAt: may06 });

    const before = Date.now();
    const rohanBefore = (await loadLendings()).filter(
      (r) => r.borrowerName === 'Rohan',
    );
    await recordBorrowerRepayment(rohanBefore, 120000);
    const after = Date.now();

    const afterFirst = await loadLendings();
    const rohanFirst = afterFirst.filter((r) => r.borrowerName === 'Rohan');
    expect(rohanFirst.map((r) => r.repaidPaise)).toEqual([50000, 70000, 0]);
    expect(rohanFirst.map((r) => r.repayments?.length)).toEqual([1, 1, 0]);
    const firstEntries = rohanFirst.slice(0, 2).map((r) => r.repayments![0]);
    expect(firstEntries.map((e) => e.amountPaise)).toEqual([50000, 70000]);
    expect(firstEntries[0].repaidAt).toBe(firstEntries[1].repaidAt);
    expect(firstEntries[0].repaidAt).toBeGreaterThanOrEqual(before);
    expect(firstEntries[0].repaidAt).toBeLessThanOrEqual(after);
    expect(firstEntries.every((e) => e.note === null)).toBe(true);
    const other = afterFirst.find((r) => r.borrowerName === 'Other');
    expect(other?.repaidPaise).toBe(0);
    expect(other?.repayments).toEqual([]);

    await recordBorrowerRepayment(
      afterFirst.filter((r) => r.borrowerName === 'Rohan'),
      80000,
    );
    const afterSecond = (await loadLendings()).filter((r) => r.borrowerName === 'Rohan');
    expect(afterSecond.map((r) => r.repaidPaise)).toEqual([50000, 100000, 50000]);
    expect(afterSecond.map((r) => r.repayments?.length)).toEqual([1, 2, 1]);
    expect(afterSecond[1].repayments![1].amountPaise).toBe(30000);
    expect(afterSecond[2].repayments![0].amountPaise).toBe(50000);
    // 02 May settled, 06 May settled, 11 May has ₹1,000 pending.
    expect(afterSecond.map((r) => r.amountPaise - r.repaidPaise)).toEqual([
      0, 0, 100000,
    ]);
  });

  it('recordBorrowerRepayment handles a single record and stores the note', async () => {
    const created = await addLending({ borrowerName: 'Asha', amountPaise: 10000 });
    const before = Date.now();
    await recordBorrowerRepayment([created], 4000, 'paid back');
    const after = Date.now();
    const [row] = await loadLendings();
    expect(row.repaidPaise).toBe(4000);
    expect(row.repayments).toHaveLength(1);
    expect(row.repayments![0].amountPaise).toBe(4000);
    expect(row.repayments![0].note).toBe('paid back');
    expect(row.repayments![0].repaidAt).toBeGreaterThanOrEqual(before);
    expect(row.repayments![0].repaidAt).toBeLessThanOrEqual(after);
  });

  it('recordBorrowerRepayment validates zero, negative and over-total amounts without changing storage', async () => {
    const created = await addLending({ borrowerName: 'Asha', amountPaise: 10000 });
    await expect(recordBorrowerRepayment([created], 0)).rejects.toThrow();
    await expect(recordBorrowerRepayment([created], -10)).rejects.toThrow();
    await expect(recordBorrowerRepayment([created], 10001)).rejects.toThrow();
    const [row] = await loadLendings();
    expect(row.repaidPaise).toBe(0);
    expect(row.repayments).toEqual([]);
  });

  it('recordBorrowerRepayment tie-breaks equal lentAt by createdAt then stored order', async () => {
    const items = [
      {
        id: 'a',
        borrowerName: 'Asha',
        amountPaise: 1000,
        repaidPaise: 0,
        lentAt: 5000,
        note: null,
        createdAt: 30,
        updatedAt: 30,
        repayments: [],
      },
      {
        id: 'b',
        borrowerName: 'Asha',
        amountPaise: 1000,
        repaidPaise: 0,
        lentAt: 5000,
        note: null,
        createdAt: 10,
        updatedAt: 10,
        repayments: [],
      },
      {
        id: 'c',
        borrowerName: 'Asha',
        amountPaise: 1000,
        repaidPaise: 0,
        lentAt: 5000,
        note: null,
        createdAt: 10,
        updatedAt: 10,
        repayments: [],
      },
    ];
    setStorage(makeStorage({ [LENDING_KEY]: JSON.stringify(items) }));
    await recordBorrowerRepayment(items, 2000);
    const rows = await loadLendings();
    expect(rows.map((r) => r.repaidPaise)).toEqual([0, 1000, 1000]);
    expect(rows[1].repayments).toHaveLength(1);
    expect(rows[2].repayments).toHaveLength(1);
  });
});
