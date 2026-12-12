import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../../ui/useTheme';
import { PaymentsProvider, setPaymentsSeed, type Payment } from '../../../data/payments';
import { DialogProvider } from '../../../ui/DialogProvider';
import { PendingCountProvider } from '../../../ui/PendingCountProvider';
import { paceSummary } from '../../../domain/paceSummary';
import { formatMoney } from '../../../ui/Money';
import { setStorage, LIMIT_KEY } from '../../../data/settings';
import { router } from 'expo-router';
import HomeScreen from '../../../../app/(tabs)/index';

// PendingPod pulls in heavy native modules (scanEngine -> notifee / paddleOcr)
// that are not part of this step; stub it out so HomeScreen renders cleanly.
jest.mock('../../../features/pending/PendingPod', () => ({
  PendingPod: () => null,
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// useFocusEffect runs on mount and records the latest callback so the tests
// can simulate the tab regaining focus (Step 7.3b).
jest.mock('expo-router', () => {
  const React = require('react');
  return {
    router: { push: jest.fn() },
    useFocusEffect: (cb: any) => {
      React.useEffect(cb, [cb]);
      const all = (globalThis as any).__focusCallbacks ?? [];
      (globalThis as any).__focusCallbacks = Array.from(new Set([...all, cb]));
    },
  };
});

function makePayment(overrides: Partial<Payment> = {}): Payment {
  return {
    id: '1',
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

async function renderAsync(node: React.ReactNode) {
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

// Simulates the Home tab regaining focus after Settings saved a new limit.
// Several hooks subscribe (Home and LendingPod), so every recorded callback
// runs, exactly as the navigation would.
async function refocusHome() {
  const callbacks: Array<() => void | (() => void)> =
    (globalThis as any).__focusCallbacks ?? [];
  expect(callbacks.length).toBeGreaterThan(0);
  await act(async () => {
    for (const cb of callbacks) cb();
  });
}

function pressByAccessibilityLabel(root: any, label: string) {
  const candidates = root.root.findAll(
    (node: any) =>
      node.props?.accessibilityLabel === label &&
      typeof node.props?.onPress === 'function',
    { deep: true },
  );
  expect(candidates.length).toBeGreaterThan(0);
  act(() => {
    candidates[0].props.onPress();
  });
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

let storedLimit: string | null = null;

beforeEach(() => {
  jest.clearAllMocks();
  setPaymentsSeed([]);
  storedLimit = null;
  (globalThis as any).__focusCallbacks = [];
  setStorage({
    getItem: jest.fn((key: string) =>
      Promise.resolve(key === LIMIT_KEY ? storedLimit : null),
    ),
    setItem: jest.fn().mockResolvedValue(undefined),
    removeItem: jest.fn().mockResolvedValue(undefined),
  });
});

describe('AnalyticsGlance', () => {
  it('shows daily pace, month-end estimate and versus last month matching paceSummary', () => {
    const now = new Date();
    const payments = [
      makePayment({
        amountPaise: 30000,
        createdAt: new Date(now.getFullYear(), now.getMonth(), 5).getTime(),
      }),
      makePayment({
        amountPaise: 20000,
        createdAt: new Date(now.getFullYear(), now.getMonth(), 10).getTime(),
      }),
    ];
    setPaymentsSeed(payments);
    const expected = paceSummary(payments, null, now);
    const root = render(<HomeScreen />);
    const text = allText(root);
    expect(text).toContain(`Daily pace ${formatMoney(expected.dailyAverage)}`);
    expect(text).toContain(
      `Month-end estimate ${formatMoney(expected.projectedMonthEnd)} (estimate)`,
    );
    expect(text).toContain(formatMoney(Math.abs(expected.versusLastMonth.diff)));
  });

  it('shows zeros for an empty month without crashing', () => {
    const root = render(<HomeScreen />);
    const text = allText(root);
    expect(text).toContain('Daily pace ₹0');
    expect(text).toContain('Month-end estimate ₹0 (estimate)');
    expect(text).toContain('vs last month, same days: — (₹0)');
  });

  it('navigates to /analytics when the Analytics link is pressed', () => {
    const root = render(<HomeScreen />);
    pressByAccessibilityLabel(root, 'Analytics');
    expect(router.push).toHaveBeenCalledWith('/analytics');
  });
});

describe('7.3b limit display after save on Home', () => {
  it('shows the stored monthly limit', async () => {
    storedLimit = '1500000';
    const root = await renderAsync(<HomeScreen />);
    expect(allText(root)).toContain('Limit ₹15,000');
  });

  it('re-reads the saved limit when the Home tab regains focus', async () => {
    storedLimit = '1500000';
    const root = await renderAsync(<HomeScreen />);
    expect(allText(root)).toContain('Limit ₹15,000');

    // Settings saves a new limit while Home stays mounted.
    storedLimit = '2000000';
    await refocusHome();

    expect(allText(root)).toContain('Limit ₹20,000');
    expect(allText(root)).not.toContain('Limit ₹15,000');
  });

  it('drops the limit UI when the limit is turned off and Home regains focus', async () => {
    storedLimit = '1500000';
    const root = await renderAsync(<HomeScreen />);
    expect(allText(root)).toContain('Limit ₹15,000');

    storedLimit = null;
    await refocusHome();

    expect(allText(root)).not.toContain('Limit ₹15,000');
  });
});
