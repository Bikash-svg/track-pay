// Step 9.1 — screen-level maths agreement (EVALS A13).
//
// The same October 2026 fixture (₹3,630 spent, ₹15,000 limit) is rendered on
// Home, Analytics and History, and each screen's own total must read ₹3,630.
// The canonical maths is proven in src/domain/__tests__/mathConsistency.test.ts;
// this file only checks that the screens agree with it.
//
// The app clock is fixed to 11 Oct 2026 so Home's "this month" window and the
// Analytics month match the fixture. All fixture data is obviously fake.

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
import { LIMIT_KEY, setStorage } from '../../../data/settings';
import HomeScreen from '../../../../app/(tabs)/index';
import AnalyticsScreen from '../../../../app/(tabs)/analytics';
import HistoryScreen from '../../../../app/(tabs)/history';

// PendingPod pulls in native scan/notification modules that are irrelevant
// here; the same stub is used by AnalyticsGlance.test.tsx.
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

function makePayment(overrides: Partial<Payment> = {}): Payment {
  return {
    id: 'p',
    amountPaise: 0,
    payeeName: 'Payee',
    payeeVpa: null,
    label: null,
    category: 'Other',
    status: 'success',
    source: 'manual',
    reviewed: true,
    createdAt: new Date(2026, 9, 1, 10, 0).getTime(),
    paidAt: null,
    upiRef: null,
    ...overrides,
  };
}

// Same fixture as the pure suite: 60000 + 45000 + 120000 + 88000 + 50000.
const OCTOBER_PAYMENTS: readonly Payment[] = [
  makePayment({
    id: 'p1',
    amountPaise: 60000,
    payeeName: 'Cafe Mocha',
    category: 'Food',
    createdAt: new Date(2026, 9, 2, 9, 0).getTime(),
  }),
  makePayment({
    id: 'p2',
    amountPaise: 45000,
    payeeName: 'Auto Rickshaw',
    category: 'Transport',
    createdAt: new Date(2026, 9, 5, 18, 30).getTime(),
  }),
  makePayment({
    id: 'p3',
    amountPaise: 120000,
    payeeName: 'City Store',
    category: 'Shopping',
    createdAt: new Date(2026, 9, 9, 12, 0).getTime(),
  }),
  makePayment({
    id: 'p4',
    amountPaise: 88000,
    payeeName: 'Power Board',
    category: 'Bills',
    createdAt: new Date(2026, 9, 11, 8, 15).getTime(),
  }),
  makePayment({
    id: 'p5',
    amountPaise: 50000,
    payeeName: 'Cafe Mocha',
    category: 'Food',
    createdAt: new Date(2026, 9, 11, 20, 0).getTime(),
  }),
];

async function renderScreen(node: React.ReactNode) {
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

beforeAll(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2026, 9, 11, 12, 0)); // 11 Oct 2026
});

afterAll(() => {
  jest.useRealTimers();
});

beforeEach(() => {
  jest.clearAllMocks();
  setPaymentsSeed([...OCTOBER_PAYMENTS]);
  setStorage({
    // Home reads the monthly limit from settings (steps 7.3).
    getItem: jest.fn((key: string) =>
      Promise.resolve(key === LIMIT_KEY ? '1500000' : null),
    ),
    setItem: jest.fn().mockResolvedValue(undefined),
    removeItem: jest.fn().mockResolvedValue(undefined),
  });
});

describe('9.1 screen-level maths agreement (October 2026 fixture)', () => {
  it('Home SpendCard shows the same spend, limit, left and daily allowance', async () => {
    const root = await renderScreen(<HomeScreen />);
    const text = allText(root);

    expect(text).toContain('₹3,630');
    expect(text).toContain('of ₹15,000 limit');
    expect(text).toContain('₹11,370 left');
    expect(text).toContain('Excludes lending');
    expect(text).toContain('Daily avg');
    expect(text).toContain('₹330');
    expect(text).toContain('Top cat');
  });

  it('Analytics shows the same spend and pace', async () => {
    const root = await renderScreen(<AnalyticsScreen />);
    const text = allText(root);

    expect(text).toContain('₹3,630 spent');
    expect(text).toContain('Daily avg');
    expect(text).toContain('₹330');
    expect(text).toContain('Projected');
    expect(text).toContain('₹10,230');
    expect(text).toContain('estimate');
  });

  it('History shows the same October total', async () => {
    const root = await renderScreen(<HistoryScreen />);
    const text = allText(root);

    expect(text).toContain('October 2026');
    expect(text).toContain('Spent ₹3,630');
  });

  it('all three screens report the identical total for the month', async () => {
    const home = allText(await renderScreen(<HomeScreen />));
    const analytics = allText(await renderScreen(<AnalyticsScreen />));
    const history = allText(await renderScreen(<HistoryScreen />));

    const total = '₹3,630';
    const reported = new Set(
      [home, analytics, history].map((text) => (text.includes(total) ? total : null)),
    );

    expect(reported).toEqual(new Set([total]));
  });
});
