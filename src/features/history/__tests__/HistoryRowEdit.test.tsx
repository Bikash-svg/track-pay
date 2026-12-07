import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../../ui/useTheme';
import { PaymentsProvider, setPaymentsSeed, type Payment } from '../../../data/payments';
import { DialogProvider } from '../../../ui/DialogProvider';
import { PendingCountProvider } from '../../../ui/PendingCountProvider';
import { setStorage } from '../../../data/settings';
import HistoryScreen from '../../../../app/(tabs)/history';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

function makePayment(overrides: Partial<Payment> = {}): Payment {
  const now = new Date(2026, 9, 5, 10, 0).getTime();
  return {
    id: 'p-1',
    amountPaise: 10000,
    payeeName: 'Alice',
    payeeVpa: null,
    label: null,
    category: 'Food',
    status: 'success',
    source: 'manual',
    reviewed: true,
    createdAt: now,
    paidAt: null,
    upiRef: null,
    ...overrides,
  };
}

function render(node: React.ReactNode) {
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
          <PaymentsProvider>
            <DialogProvider>
              <PendingCountProvider>{node}</PendingCountProvider>
            </DialogProvider>
          </PaymentsProvider>
        </ThemeProvider>
      </SafeAreaProvider>,
    );
  });
  return root;
}

function allText(root: any): string {
  return root.root
    .findAll(
      (node: any) => typeof node.type === 'string' && node.type === 'Text',
      { deep: true },
    )
    .map((node: any) =>
      Array.isArray(node.props.children)
        ? node.props.children.join('')
        : String(node.props.children ?? ''),
    )
    .join(' | ');
}

beforeEach(() => {
  jest.clearAllMocks();
  setPaymentsSeed([]);
  setStorage({
    getItem: jest.fn().mockResolvedValue(null),
    setItem: jest.fn().mockResolvedValue(undefined),
    removeItem: jest.fn().mockResolvedValue(undefined),
  });
});

function findTextInput(root: any, accessibilityLabel: string) {
  return root.root.findAll(
    (n: any) =>
      n.props?.accessibilityLabel === accessibilityLabel &&
      typeof n.props?.onChangeText === 'function' &&
      n.type?.name === 'TextInput',
    { deep: true },
  )[0];
}

function findSaveButton(root: any) {
  return root.root.findAll(
    (node: any) =>
      node.props?.accessibilityLabel === 'Save changes' &&
      typeof node.props?.onPress === 'function',
    { deep: true },
  )[0];
}

describe('History row tap-to-edit', () => {
  it('tapping the second row in a month group opens an edit dialog for that payment', () => {
    const now = new Date(2026, 9, 5, 10, 0).getTime();
    const payments = [
      makePayment({ id: 'p-1', payeeName: 'Alice', amountPaise: 10000, createdAt: now }),
      makePayment({ id: 'p-2', payeeName: 'Bob', amountPaise: 20000, createdAt: now }),
    ];
    setPaymentsSeed(payments);
    const root = render(<HistoryScreen />);

    const bobRows = root.root.findAll(
      (node: any) =>
        node.props?.accessibilityLabel === 'Bob' &&
        typeof node.props?.onPress === 'function',
      { deep: true },
    );
    expect(bobRows.length).toBeGreaterThan(0);

    act(() => {
      bobRows[0].props.onPress();
    });

    expect(findSaveButton(root)).toBeTruthy();
  });

  it('invoking Save updates only that payment', async () => {
    const now = new Date(2026, 9, 5, 10, 0).getTime();
    const payments = [
      makePayment({ id: 'p-1', payeeName: 'Alice', amountPaise: 10000, createdAt: now }),
      makePayment({ id: 'p-2', payeeName: 'Bob', amountPaise: 20000, createdAt: now }),
    ];
    setPaymentsSeed(payments);
    const root = render(<HistoryScreen />);

    const bobRows = root.root.findAll(
      (node: any) =>
        node.props?.accessibilityLabel === 'Bob' &&
        typeof node.props?.onPress === 'function',
      { deep: true },
    );
    act(() => {
      bobRows[0].props.onPress();
    });

    // Change the amount and payee in the edit form.
    const amountInput = findTextInput(root, 'Amount');
    expect(amountInput).toBeTruthy();
    act(() => {
      amountInput.props.onChangeText('50.00');
    });
    const payeeInput = findTextInput(root, 'To whom');
    expect(payeeInput).toBeTruthy();
    act(() => {
      payeeInput.props.onChangeText('Bob Updated');
    });

    act(() => {
      findSaveButton(root).props.onPress();
    });

    // HistoryScreen re-renders with the updated payment.
    const text = allText(root);
    expect(text).toContain('Bob Updated');
    expect(text).toContain('₹50');
    // Alice's row is untouched.
    expect(text).toContain('Alice');
    expect(text).toContain('₹100');
  });
});
