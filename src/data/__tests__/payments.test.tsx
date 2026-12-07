import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  PaymentsProvider,
  usePayments,
  setPaymentsSeed,
  deletePaymentById,
  type Payment,
  type PaymentInput,
} from '../payments';

const mockRemoveByPaymentId = jest.fn().mockResolvedValue(undefined);

jest.mock('../pendingItems', () => ({
  removeByPaymentId: (...args: any[]) => mockRemoveByPaymentId(...args),
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

function renderWithSeed(seed: Payment[]) {
  setPaymentsSeed(seed);
  let observed: Payment[] = [];
  let captured: {
    addFriend: (i: PaymentInput) => Promise<Payment>;
    addQr: (i: PaymentInput) => Promise<Payment>;
    updatePayment: (id: string, updates: Partial<PaymentInput>) => Promise<void>;
    deletePayment: (id: string) => Promise<void>;
  } = {
    addFriend: async () => ({} as Payment),
    addQr: async () => ({} as Payment),
    updatePayment: async () => {},
    deletePayment: async () => {},
  };
  function Probe() {
    const ctx = usePayments();
    observed = ctx.payments as Payment[];
    captured = {
      addFriend: ctx.addPayment,
      addQr: ctx.addPayment,
      updatePayment: ctx.updatePayment,
      deletePayment: ctx.deletePayment,
    };
    return null;
  }
  let root: any;
  act(() => {
    root = create(
      <PaymentsProvider>
        <Probe />
      </PaymentsProvider>
    );
  });
  return { root, get observed() { return observed; }, get addFriend() { return captured.addFriend; }, get addQr() { return captured.addQr; }, get updatePayment() { return captured.updatePayment; }, get deletePayment() { return captured.deletePayment; } };
}

describe('payments store (AsyncStorage-backed, Step 4.3)', () => {
  beforeEach(async () => {
    setPaymentsSeed([]);
    jest.clearAllMocks();
    await AsyncStorage.clear();
  });

  it('addPayment creates a payment with correct properties', async () => {
    const probe = renderWithSeed([]);
    let result: Payment;
    await act(async () => {
      result = await probe.addFriend({
        amountPaise: 12000,
        payeeName: 'Test',
        label: null,
        category: 'Food',
        createdAt: new Date(),
        source: 'manual',
        reviewed: true,
      });
    });
    expect(result!.payeeName).toBe('Test');
    expect(result!.source).toBe('manual');
    expect(result!.reviewed).toBe(true);
    expect(result!.status).toBe('success');
    expect(result!.createdAt).toBeGreaterThan(0);
  });

  it('addPayment with source receipt creates payment with reviewed false', async () => {
    const probe = renderWithSeed([]);
    let result: Payment;
    await act(async () => {
      result = await probe.addFriend({
        amountPaise: 12000,
        payeeName: 'Test',
        label: null,
        category: 'Food',
        createdAt: new Date(),
        source: 'receipt',
        reviewed: false,
      });
    });
    expect(result!.source).toBe('receipt');
    expect(result!.reviewed).toBe(false);
  });

  it('addPayment with paidAt persists the Date as a timestamp number', async () => {
    const probe = renderWithSeed([]);
    const paidAt = new Date(2026, 9, 15, 14, 30);
    let result: Payment;
    await act(async () => {
      result = await probe.addFriend({
        amountPaise: 12000,
        payeeName: 'Test',
        label: null,
        category: 'Food',
        createdAt: paidAt,
        paidAt,
        source: 'receipt',
        reviewed: false,
      });
    });
    expect(result!.paidAt).toBe(paidAt.getTime());
    const stored = (AsyncStorage.setItem as jest.Mock).mock.calls[0][1];
    expect((JSON.parse(stored) as Payment[])[0].paidAt).toBe(paidAt.getTime());
    await act(async () => {
      probe.root.unmount();
    });
    const rehydrated = renderWithSeed([]);
    await act(async () => {
      await Promise.resolve();
    });
    expect(rehydrated.observed[0].paidAt).toBe(paidAt.getTime());
  });

  it('addPayment with upiRef persists the string', async () => {
    const probe = renderWithSeed([]);
    let result: Payment;
    await act(async () => {
      result = await probe.addFriend({
        amountPaise: 12000,
        payeeName: 'Test',
        label: null,
        category: 'Food',
        createdAt: new Date(),
        upiRef: 'T1234567890123456789',
        source: 'receipt',
        reviewed: false,
      });
    });
    expect(result!.upiRef).toBe('T1234567890123456789');
  });

  it('addPayment without paidAt or upiRef defaults both to null', async () => {
    const probe = renderWithSeed([]);
    let result: Payment;
    await act(async () => {
      result = await probe.addFriend({
        amountPaise: 12000,
        payeeName: 'Test',
        label: null,
        category: 'Food',
        createdAt: new Date(),
        source: 'manual',
        reviewed: true,
      });
    });
    expect(result!.paidAt).toBeNull();
    expect(result!.upiRef).toBeNull();
  });

  it('updatePayment changes specified fields only', async () => {
    const initialPayment: Payment = {
      id: 'test-id',
      amountPaise: 10000,
      payeeName: 'Test',
      payeeVpa: null,
      label: null,
      category: 'Food',
      status: 'success',
      source: 'manual',
      reviewed: true,
      createdAt: 1234567890,
      paidAt: null,
      upiRef: null,
    };
    const probe = renderWithSeed([initialPayment]);
    let updateResult: any;
    await act(async () => {
      updateResult = await probe.updatePayment('test-id', {
        amountPaise: 15000,
        payeeName: 'Updated',
      });
    });
    expect(probe.observed.length).toBe(1);
    expect(probe.observed[0].payeeName).toBe('Updated');
    expect(probe.observed[0].amountPaise).toBe(15000);
  });

  it('updatePayment applies paidAt (Date and null) and upiRef (string and null)', async () => {
    const initialPayment: Payment = {
      id: 'test-id',
      amountPaise: 10000,
      payeeName: 'Test',
      payeeVpa: null,
      label: null,
      category: 'Food',
      status: 'success',
      source: 'receipt',
      reviewed: true,
      createdAt: 1234567890,
      paidAt: 1000000000,
      upiRef: 'UPI-ORIGINAL',
    };
    const probe = renderWithSeed([initialPayment]);
    await act(async () => {
      await probe.updatePayment('test-id', {
        paidAt: new Date(2026, 9, 15, 14, 30),
        upiRef: 'UPI-UPDATED',
      });
    });
    expect(probe.observed[0].paidAt).toBe(new Date(2026, 9, 15, 14, 30).getTime());
    expect(probe.observed[0].upiRef).toBe('UPI-UPDATED');
    // Omitted fields stay untouched.
    expect(probe.observed[0].amountPaise).toBe(10000);
    expect(probe.observed[0].source).toBe('receipt');
  });

  it('updatePayment clears paidAt and upiRef when set to null', async () => {
    const initialPayment: Payment = {
      id: 'test-id',
      amountPaise: 10000,
      payeeName: 'Test',
      payeeVpa: null,
      label: null,
      category: 'Food',
      status: 'success',
      source: 'receipt',
      reviewed: true,
      createdAt: 1234567890,
      paidAt: 1000000000,
      upiRef: 'UPI-ORIGINAL',
    };
    const probe = renderWithSeed([initialPayment]);
    await act(async () => {
      await probe.updatePayment('test-id', { paidAt: null, upiRef: null });
    });
    expect(probe.observed[0].paidAt).toBeNull();
    expect(probe.observed[0].upiRef).toBeNull();
  });

  it('updatePayment on non-existent id -> no-op', async () => {
    const probe = renderWithSeed([]);
    let updateResult: any;
    await act(async () => {
      updateResult = await probe.updatePayment('non-existent-id', { payeeName: 'New' });
    });
    expect(probe.observed.length).toBe(0);
  });

  it('deletePayment removes the payment from state and AsyncStorage', async () => {
    const first: Payment = {
      id: 'payment-1', amountPaise: 100, payeeName: 'Test One', payeeVpa: null,
      label: null, category: 'Food', status: 'success', source: 'manual', reviewed: true,
      createdAt: 1, paidAt: null, upiRef: null,
    };
    const second: Payment = {
      ...first, id: 'payment-2', payeeName: 'Test Two', createdAt: 2,
    };
    const probe = renderWithSeed([first, second]);

    await act(async () => {
      await probe.deletePayment(first.id);
    });

    expect(probe.observed).toEqual([second]);
    expect(AsyncStorage.setItem).toHaveBeenCalled();
    const stored = (AsyncStorage.setItem as jest.Mock).mock.calls[0][1];
    expect(JSON.parse(stored)).toEqual([second]);
    expect(mockRemoveByPaymentId).toHaveBeenCalledWith(first.id);
  });

  it('deletePaymentById removes the payment and its pending screenshot', async () => {
    const first: Payment = {
      id: 'payment-1', amountPaise: 100, payeeName: 'Test One', payeeVpa: null,
      label: null, category: 'Food', status: 'success', source: 'manual', reviewed: true,
      createdAt: 1, paidAt: null, upiRef: null,
    };
    const second: Payment = {
      ...first, id: 'payment-2', payeeName: 'Test Two', createdAt: 2,
    };
    await AsyncStorage.setItem('trackpay:payments', JSON.stringify([first, second]));

    await deletePaymentById(first.id);

    const stored = await AsyncStorage.getItem('trackpay:payments');
    expect(JSON.parse(stored as string)).toEqual([second]);
    expect(mockRemoveByPaymentId).toHaveBeenCalledWith(first.id);
  });

  it('addPayment writes to AsyncStorage', async () => {
    const probe = renderWithSeed([]);
    await act(async () => {
      await probe.addFriend({
        amountPaise: 12000,
        payeeName: 'Test',
        label: null,
        category: 'Food',
        createdAt: new Date(),
        source: 'manual',
        reviewed: true,
      });
    });
    expect(AsyncStorage.setItem).toHaveBeenCalled();
    const stored = (AsyncStorage.setItem as jest.Mock).mock.calls[0][1];
    const parsed = JSON.parse(stored) as Payment[];
    expect(parsed.length).toBe(1);
    expect(parsed[0].payeeName).toBe('Test');
  });
});
