import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../../ui/useTheme';
import { PaymentsProvider, setPaymentsSeed, type Payment } from '../../../data/payments';
import { DialogProvider } from '../../../ui/DialogProvider';
import { PendingCountProvider } from '../../../ui/PendingCountProvider';
import { setStorage } from '../../../data/settings';
import { router } from 'expo-router';
import HomeScreen from '../../../../app/(tabs)/index';

// PendingPod pulls in heavy native modules; stub it out.
jest.mock('../../../features/pending/PendingPod', () => ({
  PendingPod: () => null,
}));

// PaymentFormDialog renders for real (wrapped in ThemeProvider); no native
// modules are needed because the date picker stays closed on mount.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    router: { push: jest.fn() },
    useFocusEffect: (cb: any) => {
      React.useEffect(cb, [cb]);
    },
  };
});

function makePayment(overrides: Partial<Payment> = {}): Payment {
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
    createdAt: new Date(2026, 9, 5, 10, 0).getTime(),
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

beforeEach(async () => {
  jest.clearAllMocks();
  // A 6.5 delete persists an empty list; clear it so the next test's seed wins.
  await AsyncStorage.clear();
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

describe('Home Add manually navigation (A 9.6)', () => {
  it('opens the full-page /add-payment flow instead of the add-mode dialog', () => {
    const root = render(<HomeScreen />);
    const addButton = root.root.findAll(
      (node: any) =>
        node.props?.accessibilityLabel === 'Add manually' &&
        typeof node.props?.onPress === 'function',
      { deep: true },
    )[0];
    expect(addButton).toBeDefined();
    act(() => {
      addButton.props.onPress();
    });
    expect(router.push).toHaveBeenCalledWith('/add-payment');
    expect(findSaveButton(root)).toBeFalsy();
    expect(allText(root)).not.toContain('Add Payment');
  });
});

describe('Home row tap-to-edit', () => {
  it('tapping a real Recent Payment row opens an edit dialog for that payment', () => {
    const payments = [makePayment({ id: 'p-1', payeeName: 'Alice', amountPaise: 10000 })];
    setPaymentsSeed(payments);
    const root = render(<HomeScreen />);

    const rows = root.root.findAll(
      (node: any) =>
        node.props?.accessibilityLabel === 'Alice, Food' &&
        typeof node.props?.onPress === 'function',
      { deep: true },
    );
    expect(rows.length).toBeGreaterThan(0);

    act(() => {
      rows[0].props.onPress();
    });

    // The edit dialog should now be visible with a Save changes button.
    expect(findSaveButton(root)).toBeTruthy();
    // The title now comes from the Dialog, not from the form itself.
    expect(allText(root)).toContain('Edit Payment');
  });

  it('invoking Save updates the payment', async () => {
    const payments = [makePayment({ id: 'p-1', payeeName: 'Alice', amountPaise: 10000 })];
    setPaymentsSeed(payments);
    const root = render(<HomeScreen />);

    const rows = root.root.findAll(
      (node: any) =>
        node.props?.accessibilityLabel === 'Alice, Food' &&
        typeof node.props?.onPress === 'function',
      { deep: true },
    );
    act(() => {
      rows[0].props.onPress();
    });

    // Change the amount and payee in the edit form.
    const amountInput = findTextInput(root, 'Amount');
    expect(amountInput).toBeTruthy();
    act(() => {
      amountInput.props.onChangeText('200.00');
    });
    const payeeInput = findTextInput(root, 'To whom');
    expect(payeeInput).toBeTruthy();
    act(() => {
      payeeInput.props.onChangeText('Bob');
    });

    act(() => {
      findSaveButton(root).props.onPress();
    });

    // HomeScreen re-renders with the updated payment.
    const text = allText(root);
    expect(text).toContain('Bob');
    expect(text).toContain('₹200');
  });
});

describe('A 6.5 delete from the edit dialog', () => {
  function openEdit(root: any) {
    const rows = root.root.findAll(
      (node: any) =>
        node.props?.accessibilityLabel === 'Alice, Food' &&
        typeof node.props?.onPress === 'function',
      { deep: true },
    );
    expect(rows.length).toBeGreaterThan(0);
    act(() => {
      rows[0].props.onPress();
    });
  }

  function deleteButtons(alertSpy: jest.SpyInstance): any[] {
    const [title, , buttons] = alertSpy.mock.calls[0] as any[];
    expect(title).toBe('Delete payment to Alice?');
    return buttons;
  }

  it('asks with the payee name and removes the payment only after confirming', async () => {
    setPaymentsSeed([makePayment({ id: 'p-1', payeeName: 'Alice' })]);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((() => {}) as any);
    const root = render(<HomeScreen />);
    openEdit(root);

    const del = root.root.findAll(
      (n: any) => n.props?.accessibilityLabel === 'Delete payment' && typeof n.props?.onPress === 'function',
      { deep: true },
    )[0];
    expect(del).toBeTruthy();
    act(() => {
      del.props.onPress();
    });

    expect(alertSpy).toHaveBeenCalledTimes(1);
    const buttons = deleteButtons(alertSpy);
    const confirm = buttons.find((b: any) => b.text === 'Delete');
    expect(confirm).toBeTruthy();
    await act(async () => {
      await confirm.onPress();
    });

    expect(allText(root)).not.toContain('Alice');
    alertSpy.mockRestore();
  });

  it('does not delete when the confirmation is cancelled', async () => {
    setPaymentsSeed([makePayment({ id: 'p-1', payeeName: 'Alice' })]);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((() => {}) as any);
    const root = render(<HomeScreen />);
    openEdit(root);

    const del = root.root.findAll(
      (n: any) => n.props?.accessibilityLabel === 'Delete payment' && typeof n.props?.onPress === 'function',
      { deep: true },
    )[0];
    act(() => {
      del.props.onPress();
    });

    const buttons = deleteButtons(alertSpy);
    const cancel = buttons.find((b: any) => b.text === 'Cancel');
    expect(cancel).toBeTruthy();
    await act(async () => {
      if (cancel.onPress) await cancel.onPress();
    });

    expect(allText(root)).toContain('Alice');
    alertSpy.mockRestore();
  });
});
