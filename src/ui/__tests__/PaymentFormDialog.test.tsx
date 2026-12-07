import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../useTheme';
import { PaymentFormDialog } from '../PaymentFormDialog';
import type { Payment } from '../../data/payments';

function makePayment(overrides: Partial<Payment> = {}): Payment {
  return {
    id: 'p-1',
    amountPaise: 12000,
    payeeName: 'Alice',
    payeeVpa: null,
    label: null,
    category: 'Food',
    status: 'success',
    source: 'receipt',
    reviewed: true,
    createdAt: new Date(2026, 9, 5, 10, 0).getTime(),
    paidAt: new Date(2026, 9, 5, 11, 0).getTime(),
    upiRef: 'UPI-ORIGINAL',
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('PaymentFormDialog edit mode', () => {
  it('preserves source, paidAt and upiRef when saving an existing receipt payment', async () => {
    const onSaved = jest.fn();
    const payment = makePayment();
    let root: any;
    act(() => {
      root = create(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 392, height: 844 },
            insets: { top: 24, right: 0, bottom: 0, left: 0 },
          }}
        >
          <ThemeProvider>
            <PaymentFormDialog
              mode="edit"
              initial={payment}
              onSaved={onSaved}
              onCancel={() => {}}
            />
          </ThemeProvider>
        </SafeAreaProvider>,
      );
    });

    // Form opens with editable fields prefilled.
    act(() => {
      const matches = root.root.findAll(
        (node: any) => node.props?.accessibilityLabel === 'Save changes',
        { deep: true },
      );
      const saveBtn = matches.find((node: any) => typeof node.props?.onPress === 'function');
      saveBtn.props.onPress();
    });

    expect(onSaved).toHaveBeenCalledTimes(1);
    const input = onSaved.mock.calls[0][0];
    expect(input.source).toBe('receipt');
    expect(input.paidAt).toEqual(new Date(2026, 9, 5, 11, 0));
    expect(input.upiRef).toBe('UPI-ORIGINAL');
    expect(input.amountPaise).toBe(12000);
    expect(input.payeeName).toBe('Alice');
    expect(input.reviewed).toBe(true);
  });

  it('add mode still uses source "manual"', async () => {
    const onSaved = jest.fn();
    let root: any;
    act(() => {
      root = create(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 392, height: 844 },
            insets: { top: 24, right: 0, bottom: 0, left: 0 },
          }}
        >
          <ThemeProvider>
            <PaymentFormDialog mode="add" onSaved={onSaved} onCancel={() => {}} />
          </ThemeProvider>
        </SafeAreaProvider>,
      );
    });

    // Add mode starts with an empty form: the Save button is disabled until
    // valid values are entered. Fill in amount and payee via the host
    // TextInputs (not the Field wrappers), then save.
    act(() => {
      const amountInput = root.root.findAll(
        (n: any) => n.props?.accessibilityLabel === 'Amount'
          && typeof n.props?.onChangeText === 'function'
          && n.type?.name === 'TextInput',
        { deep: true },
      )[0];
      amountInput.props.onChangeText('120.00');
    });
    act(() => {
      const payeeInput = root.root.findAll(
        (n: any) => n.props?.accessibilityLabel === 'To whom'
          && typeof n.props?.onChangeText === 'function'
          && n.type?.name === 'TextInput',
        { deep: true },
      )[0];
      payeeInput.props.onChangeText('Bob');
    });

    act(() => {
      const matches = root.root.findAll(
        (node: any) => node.props?.accessibilityLabel === 'Save',
        { deep: true },
      );
      const saveBtn = matches.find((node: any) => typeof node.props?.onPress === 'function');
      saveBtn.props.onPress();
    });

    expect(onSaved).toHaveBeenCalledTimes(1);
    const input = onSaved.mock.calls[0][0];
    expect(input.source).toBe('manual');
    expect(input.paidAt).toBeUndefined();
    expect(input.upiRef).toBeUndefined();
    expect(input.amountPaise).toBe(12000);
    expect(input.payeeName).toBe('Bob');
  });
});
