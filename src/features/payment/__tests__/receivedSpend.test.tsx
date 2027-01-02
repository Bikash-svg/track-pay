import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../../ui/useTheme';
import {
  PaymentsProvider,
  setPaymentsSeed,
  type Payment,
} from '../../../data/payments';
import { DialogProvider } from '../../../ui/DialogProvider';
import { PendingCountProvider } from '../../../ui/PendingCountProvider';
import { setStorage } from '../../../data/settings';
import { setPaymentsSeed as seedPayments } from '../../../data/payments';
import { copy } from '../../../ui/copy';
import { SpendCard } from '../../../ui/SpendCard';
import HomeScreen from '../../../../app/(tabs)/index';
import AnalyticsScreen from '../../../../app/(tabs)/analytics';
import HistoryScreen from '../../../../app/(tabs)/history';

jest.mock('../../../features/pending/PendingPod', () => ({
  PendingPod: () => null,
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    router: { push: jest.fn(), replace: jest.fn() },
    useFocusEffect: (cb: any) => {
      React.useEffect(cb, [cb]);
    },
  };
});

jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: (props: any) => React.createElement('DateTimePicker', props),
  };
});

jest.mock('lucide-react-native', () => {
  const React = require('react');
  const { View } = require('react-native');
  const make = (name: string) => (props: Record<string, unknown>) =>
    React.createElement(View, { ...props, testID: `icon-${name}` });
  return {
    X: make('X'),
    Settings: make('Settings'),
    Info: make('Info'),
    User: make('User'),
    AlignLeft: make('AlignLeft'),
    CalendarDays: make('CalendarDays'),
    Utensils: make('Utensils'),
    ShoppingBag: make('ShoppingBag'),
    Receipt: make('Receipt'),
    Car: make('Car'),
    ShoppingBasket: make('ShoppingBasket'),
    Handshake: make('Handshake'),
    Download: make('Download'),
    Search: make('Search'),
    ReceiptText: make('ReceiptText'),
    Camera: make('Camera'),
    Pencil: make('Pencil'),
    ArrowRight: make('ArrowRight'),
    ArrowUpRight: make('ArrowUpRight'),
    Check: make('Check'),
  };
});

function currentMonthDate(day = 5, base: Date = new Date()): number {
  const safeDay = Math.min(day, base.getDate());
  const candidate = new Date(
    base.getFullYear(),
    base.getMonth(),
    safeDay,
    10,
    0,
  ).getTime();
  return Math.min(candidate, base.getTime());
}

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
    createdAt: currentMonthDate(),
    paidAt: null,
    upiRef: null,
    ...overrides,
  };
}

function renderScreen(node: React.ReactNode) {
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

const SPEND = makePayment({
  id: 'spend',
  payeeName: 'Cafe Mocha',
  amountPaise: 10000,
  direction: 'spend',
});
const RECEIVED = makePayment({
  id: 'received',
  payeeName: 'Rohan',
  amountPaise: 5000,
  category: 'Other',
  direction: 'received',
  createdAt: currentMonthDate(6),
});

describe('Received/Spend on screens', () => {
  it('Home Spend card counts Spend only while recent rows still list Received with a plus sign', () => {
    seedPayments([SPEND, RECEIVED]);
    const root = renderScreen(<HomeScreen />);
    const card = root.root.findByType(SpendCard);
    expect(card.props.stats.spent).toBe(10000);
    const text = allText(root);
    expect(text).toContain('Rohan');
    expect(text).toContain('+₹50');
  });

  it('History Spent total excludes Received but still shows the row and tag', () => {
    seedPayments([SPEND, RECEIVED]);
    const root = renderScreen(<HistoryScreen />);
    const text = allText(root);
    expect(text).toContain('Spent ₹100');
    expect(text).not.toContain('Spent ₹150');
    expect(text).toContain('Rohan');
    expect(text).toContain('Received');
  });

  it('Analytics totals exclude Received', () => {
    seedPayments([SPEND, RECEIVED]);
    const root = renderScreen(<AnalyticsScreen />);
    const text = allText(root);
    expect(text).toContain('₹100 spent');
    expect(text).not.toContain('₹150 spent');
  });

  it('Edit dialog can switch Spend to Received and the History total updates', async () => {
    seedPayments([SPEND]);
    const root = renderScreen(<HistoryScreen />);
    expect(allText(root)).toContain('Spent ₹100');

    const row = root.root.findAll(
      (n: any) =>
        n.props?.accessibilityLabel === 'Cafe Mocha' &&
        typeof n.props?.onPress === 'function',
      { deep: true },
    )[0];
    expect(row).toBeDefined();
    act(() => {
      row.props.onPress();
    });

    const received = root.root.findAll(
      (n: any) =>
        n.props?.accessibilityRole === 'button' &&
        n.props?.accessibilityLabel === copy.received &&
        typeof n.props?.onPress === 'function',
      { deep: true },
    )[0];
    expect(received).toBeDefined();
    act(() => {
      received.props.onPress();
    });

    const save = root.root.findAll(
      (n: any) =>
        n.props?.accessibilityRole === 'button' &&
        n.props?.accessibilityLabel === copy.saveChanges &&
        typeof n.props?.onPress === 'function',
      { deep: true },
    )[0];
    expect(save).toBeDefined();
    await act(async () => {
      await save.props.onPress();
    });

    const text = allText(root);
    expect(text).toContain('Spent ₹0');
    expect(text).toContain('Cafe Mocha');
    expect(text).toContain('Received');
  });

  it('currentMonthDate fixtures never land in the future on any day of the month', () => {
    const now = new Date();
    for (const day of [1, 5, 6, 10, 20, 31]) {
      expect(currentMonthDate(day, now)).toBeLessThanOrEqual(now.getTime());
    }
  });

  it('currentMonthDate clamps to its base when the wall clock is 1 ms later (regression)', () => {
    const base = new Date('2027-01-02T02:00:00');
    jest.useFakeTimers();
    try {
      jest.setSystemTime(new Date(base.getTime() + 1));
      expect(currentMonthDate(5, base)).toBe(base.getTime());
      expect(currentMonthDate(1, base)).toBe(
        new Date(2027, 0, 1, 10, 0).getTime(),
      );
    } finally {
      jest.useRealTimers();
    }
  });
});
