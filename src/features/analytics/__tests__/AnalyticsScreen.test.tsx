// Step 7.3b — the Analytics screen must read the stored monthly limit (it
// used to hardcode `limit = null`). These tests prove the limit reaches
// paceSummary, TrajectoryChart and MonthlyTrend, and that focus re-reads it.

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
import { LIMIT_KEY, setStorage } from '../../../data/settings';
import AnalyticsScreen from '../../../../app/(tabs)/analytics';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// useFocusEffect runs on mount and records the latest callback so a test can
// simulate the tab regaining focus.
jest.mock('expo-router', () => {
  const React = require('react');
  return {
    router: { push: jest.fn() },
    useFocusEffect: (cb: any) => {
      React.useEffect(cb, [cb]);
      const all = (globalThis as any).__analyticsFocusCallbacks ?? [];
      (globalThis as any).__analyticsFocusCallbacks = Array.from(
        new Set([...all, cb]),
      );
    },
  };
});

function makePayment(overrides: Partial<Payment> = {}): Payment {
  return {
    id: 'p-1',
    amountPaise: 30000,
    payeeName: 'Alice',
    payeeVpa: null,
    label: null,
    category: 'Food',
    status: 'success',
    source: 'manual',
    reviewed: true,
    // Fixed date consistent with this suite's fake timer (14 Dec 2026).
    createdAt: new Date(2026, 11, 5, 10, 0).getTime(),
    paidAt: null,
    upiRef: null,
    ...overrides,
  };
}

let storedLimit: string | null = null;

beforeEach(() => {
  jest.clearAllMocks();
  setPaymentsSeed([makePayment()]);
  storedLimit = null;
  (globalThis as any).__analyticsFocusCallbacks = [];
  setStorage({
    getItem: jest.fn((key: string) =>
      Promise.resolve(key === LIMIT_KEY ? storedLimit : null),
    ),
    setItem: jest.fn().mockResolvedValue(undefined),
    removeItem: jest.fn().mockResolvedValue(undefined),
  });
});

async function renderScreen() {
  let root: any;
  await act(async () => {
    root = create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 392, height: 844 },
          insets: { top: 24, right: 0, bottom: 0, left: 0 },
        }}
      >
        <ThemeProvider>
          <PaymentsProvider>
            <AnalyticsScreen />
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

describe('7.3b limit display on Analytics', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 14, 12) });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('wires the stored limit into the pace card, the trajectory ceiling and the monthly trend', async () => {
    storedLimit = '1500000';
    const root = await renderScreen();
    const text = allText(root);

    expect(text).toContain('Daily avg');
    expect(text).toContain('₹21');
    expect(text).toContain('₹15,000 ceiling');
    expect(text).toContain('Limit ₹15,000');
  });

  it('shows no limit UI when no limit is stored', async () => {
    storedLimit = null;
    const root = await renderScreen();
    const text = allText(root);

    expect(text).toContain('Daily avg');
    expect(text).toContain('₹21');
    expect(text).not.toContain('ceiling');
    expect(text).not.toContain('Limit');
  });

  it('re-reads the saved limit when Analytics regains focus', async () => {
    storedLimit = '1500000';
    const root = await renderScreen();
    expect(allText(root)).toContain('Limit ₹15,000');

    storedLimit = '2000000';
    const callbacks: Array<() => void | (() => void)> =
      (globalThis as any).__analyticsFocusCallbacks ?? [];
    expect(callbacks.length).toBeGreaterThan(0);
    await act(async () => {
      for (const cb of callbacks) cb();
    });

    expect(allText(root)).toContain('Limit ₹20,000');
    expect(allText(root)).not.toContain('Limit ₹15,000');
  });
});
