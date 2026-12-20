import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeProvider } from '../../../ui/useTheme';
import {
  PaymentsProvider,
  usePayments,
  setPaymentsSeed,
  type Payment,
  type PaymentInput,
} from '../../../data/payments';
import { setStorage } from '../../../data/settings';
import { DataSection } from '../../settings/DataSection';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';

const mockHandleLimitAlerts = jest.fn().mockResolvedValue(undefined);
jest.mock('../../../notifications/limitAlerts', () => ({
  handleLimitAlerts: (...args: any[]) => mockHandleLimitAlerts(...args),
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///cache/',
  writeAsStringAsync: jest.fn().mockResolvedValue(undefined),
  readAsStringAsync: jest.fn().mockResolvedValue(''),
}));
jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn().mockResolvedValue({ canceled: true, assets: [] }),
}));
jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn().mockResolvedValue(true),
  shareAsync: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('expo-print', () => ({
  printToFileAsync: jest.fn().mockResolvedValue({ uri: 'file:///statement.pdf' }),
}));
jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: (props: any) => React.createElement('DateTimePicker', props),
  };
});

function makePayment(overrides: Partial<Payment> = {}): Payment {
  return {
    id: 'p-1',
    amountPaise: 10000,
    payeeName: 'Cafe Mocha',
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

function makeStorage() {
  const store: Record<string, string> = {};
  return {
    getItem: async (key: string) => store[key] ?? null,
    setItem: async (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: async (key: string) => {
      delete store[key];
    },
  };
}

function renderStore(extra: React.ReactNode = null) {
  let observed: Payment[] = [];
  let api: ReturnType<typeof usePayments> | null = null;
  function Probe() {
    api = usePayments();
    observed = api.payments as Payment[];
    return <>{JSON.stringify(observed.map((p) => ({ id: p.id, direction: p.direction })))}</>;
  }
  let root: any;
  act(() => {
    root = create(
      <ThemeProvider>
        <PaymentsProvider>
          <Probe />
          {extra}
        </PaymentsProvider>
      </ThemeProvider>,
    );
  });
  return {
    root,
    get observed() {
      return observed;
    },
    get api() {
      return api!;
    },
  };
}

function input(overrides: Partial<PaymentInput> = {}): PaymentInput {
  return {
    amountPaise: 10000,
    payeeName: 'Cafe Mocha',
    label: null,
    category: 'Food',
    createdAt: new Date(2026, 9, 5, 10, 0),
    source: 'manual',
    reviewed: true,
    ...overrides,
  };
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  setPaymentsSeed([]);
  setStorage(makeStorage());
  jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('payments direction store', () => {
  it('addPayment defaults old-style input to Spend and stores Received when set', async () => {
    const store = renderStore();
    await act(async () => {
      await store.api.addPayment(input());
    });
    expect(store.observed[0].direction).toBe('spend');
    await act(async () => {
      await store.api.addPayment(input({ payeeName: 'Rohan', direction: 'received' }));
    });
    expect(store.observed.find((p) => p.payeeName === 'Rohan')?.direction).toBe('received');
  });

  it('updatePayment can switch direction', async () => {
    setPaymentsSeed([makePayment({ id: 'p-1' })]);
    const store = renderStore();
    await act(async () => {
      await store.api.updatePayment('p-1', { direction: 'received' });
    });
    expect(store.observed[0].direction).toBe('received');
    await act(async () => {
      await store.api.updatePayment('p-1', { direction: 'spend' });
    });
    expect(store.observed[0].direction).toBe('spend');
  });

  it('limit alerts count Spend only and do not fire for a Received save', async () => {
    setPaymentsSeed([
      makePayment({
        id: 'old-received',
        amountPaise: 500000,
        direction: 'received',
        createdAt: new Date().getTime(),
      }),
    ]);
    const store = renderStore();
    await act(async () => {
      await store.api.addPayment(
        input({ amountPaise: 50000, direction: 'received', createdAt: new Date() }),
      );
    });
    expect(mockHandleLimitAlerts).not.toHaveBeenCalled();
    await act(async () => {
      await store.api.addPayment(
        input({ amountPaise: 10000, direction: 'spend', createdAt: new Date() }),
      );
    });
    expect(mockHandleLimitAlerts).toHaveBeenCalledTimes(1);
    const [spent] = mockHandleLimitAlerts.mock.calls[0];
    expect(spent).toBe(10000);
  });
});

function pressTextButton(root: any, label: string) {
  const button = root.root.find(
    (node: any) =>
      typeof node.props?.onPress === 'function' &&
      typeof node.props?.children === 'string' &&
      node.props.children === label,
  );
  act(() => {
    button.props.onPress();
  });
}

async function runAlertAction(alertMock: jest.Mock, text: string) {
  const call = alertMock.mock.calls.find((c: any[]) => Array.isArray(c[2])) as any[];
  expect(call).toBeDefined();
  const action = (call[2] as Array<{ text: string; onPress?: () => any }>).find(
    (b) => b.text === text,
  );
  expect(action).toBeDefined();
  await act(async () => {
    await action?.onPress?.();
  });
}

describe('DataSection direction export/import', () => {
  it('export includes direction', async () => {
    setPaymentsSeed([makePayment({ id: 'r1', direction: 'received' })]);
    const store = renderStore(<DataSection />);
    pressTextButton(store.root, 'Export');
    await runAlertAction(Alert.alert as jest.Mock, 'Export');
    expect(FileSystem.writeAsStringAsync).toHaveBeenCalled();
    const json = (FileSystem.writeAsStringAsync as jest.Mock).mock.calls[0][1];
    const parsed = JSON.parse(json);
    expect(parsed.payments[0].direction).toBe('received');
  });

  it('import accepts rows without direction as Spend', async () => {
    (DocumentPicker.getDocumentAsync as any).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///legacy.json' }],
    });
    (FileSystem.readAsStringAsync as any).mockResolvedValueOnce(
      JSON.stringify({
        version: 1,
        payments: [
          {
            id: 'legacy-1',
            amountPaise: 5000,
            payeeName: 'Legacy Payee',
            payeeVpa: null,
            label: null,
            category: 'Food',
            status: 'success',
            source: 'manual',
            reviewed: true,
            createdAt: new Date(2026, 9, 5, 10, 0).getTime(),
            paidAt: null,
            upiRef: null,
          },
        ],
        exportedAt: Date.now(),
      }),
    );
    const store = renderStore(<DataSection />);
    pressTextButton(store.root, 'Import');
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    await runAlertAction(Alert.alert as jest.Mock, 'Merge with existing');
    const imported = store.observed.find((p) => p.payeeName === 'Legacy Payee');
    expect(imported).toBeDefined();
    expect(imported?.direction).toBe('spend');
  });
});
