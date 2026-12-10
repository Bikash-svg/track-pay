import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContext } from '@react-navigation/native';
import { ThemeProvider } from '../../../ui/useTheme';
import { PayRow } from '../../../ui/PayRow';
import {
  PaymentsProvider,
  setPaymentsSeed,
  type Payment,
} from '../../../data/payments';
import { setStorage } from '../../../data/settings';
import { DialogProvider } from '../../../ui/DialogProvider';
import { MonthGroup } from '../MonthGroup';
import HistoryScreen from '../../../../app/(tabs)/history';
import { dateLabel } from '../../../domain/dateLabel';
import type { LendingRecord } from '../../../data/lending';

const mockLoadLendings = jest.fn();
const mockPush = jest.fn();
const mockFocusRan = new Set<any>();

jest.mock('../../../data/lending', () => ({
  loadLendings: () => mockLoadLendings(),
}));

jest.mock('expo-router', () => ({
  router: { push: (...args: any[]) => mockPush(...args) },
  useFocusEffect: (cb: any) => {
    if (typeof cb === 'function' && !mockFocusRan.has(cb)) {
      mockFocusRan.add(cb);
      cb();
    }
  },
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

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

function makeLending(overrides: Partial<LendingRecord> = {}): LendingRecord {
  const lentAt = new Date(2026, 9, 8, 10, 0).getTime();
  return {
    id: 'l-1',
    borrowerName: 'Asha',
    amountPaise: 50000,
    repaidPaise: 0,
    lentAt,
    note: null,
    createdAt: lentAt,
    updatedAt: lentAt,
    ...overrides,
  };
}

function render(node: React.ReactNode) {
  let root: any;
  act(() => {
    root = create(<ThemeProvider>{node}</ThemeProvider>);
  });
  return root;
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
            <DialogProvider>{node}</DialogProvider>
          </PaymentsProvider>
        </ThemeProvider>
      </SafeAreaProvider>,
    );
  });
  return root;
}

async function renderScreenAsync(node: React.ReactNode) {
  let root: any;
  await act(async () => {
    root = create(
      <NavigationContext.Provider value={{} as any}>
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 392, height: 844 },
            insets: { top: 24, right: 0, bottom: 0, left: 0 },
          }}
        >
          <ThemeProvider>
            <PaymentsProvider>
              <DialogProvider>{node}</DialogProvider>
            </PaymentsProvider>
          </ThemeProvider>
        </SafeAreaProvider>
      </NavigationContext.Provider>,
    );
  });
  return root;
}

function pressHeader(root: any) {
  const headers = root.root.findAll(
    (node: any) =>
      node.props?.testID === 'month-group-header' &&
      typeof node.props?.onPress === 'function',
    { deep: true },
  );
  expect(headers.length).toBeGreaterThan(0);
  act(() => {
    headers[0].props.onPress();
  });
}

function pressHeaderAt(root: any, index: number) {
  const headers = root.root.findAll(
    (node: any) =>
      node.props?.testID === 'month-group-header' &&
      typeof node.props?.onPress === 'function',
    { deep: true },
  );
  expect(headers.length).toBeGreaterThan(index);
  act(() => {
    headers[index].props.onPress();
  });
}

function findSearchInput(root: any) {
  return root.root.findAll(
    (node: any) =>
      node.props?.accessibilityLabel === 'Search payee, note or category' &&
      typeof node.props?.onChangeText === 'function',
    { deep: true },
  )[0];
}

function rowCount(root: any): number {
  return root.root.findAllByType(PayRow).length;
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
  mockLoadLendings.mockResolvedValue([]);
  setStorage({
    getItem: jest.fn().mockResolvedValue(null),
    setItem: jest.fn().mockResolvedValue(undefined),
    removeItem: jest.fn().mockResolvedValue(undefined),
  });
});

describe('MonthGroup', () => {
  it('renders the month name and the month spend', () => {
    const payments = [
      makePayment({ id: 'a', amountPaise: 10000 }),
      makePayment({ id: 'b', amountPaise: 20000 }),
    ];
    const root = render(
      <MonthGroup
        year={2026}
        month={9}
        payments={payments}
        now={new Date(2026, 9, 20)}
        defaultOpen={false}
        onRowPress={() => {}}
      />,
    );

    const text = allText(root);
    expect(text).toContain('October 2026');
    expect(text).toContain('Spent ₹300');
    expect(rowCount(root)).toBe(0);
  });

  it('expands and collapses when the header is tapped', () => {
    const root = render(
      <MonthGroup
        year={2026}
        month={9}
        payments={[makePayment()]}
        now={new Date(2026, 9, 20)}
        defaultOpen={false}
        onRowPress={() => {}}
      />,
    );

    expect(rowCount(root)).toBe(0);
    pressHeader(root);
    expect(rowCount(root)).toBe(1);
    pressHeader(root);
    expect(rowCount(root)).toBe(0);
  });

  it('opens the current month without a tap', () => {
    const now = new Date();
    const current = new Date(now.getFullYear(), now.getMonth(), 10);
    const previous = new Date(now.getFullYear(), now.getMonth() - 1, 10);
    setPaymentsSeed([
      makePayment({
        id: 'current',
        payeeName: 'Current Payee',
        createdAt: current.getTime(),
      }),
      makePayment({
        id: 'previous',
        payeeName: 'Previous Payee',
        createdAt: previous.getTime(),
      }),
    ]);

    const root = renderScreen(<HistoryScreen />);

    const text = allText(root);
    expect(text).toContain('Current Payee');
    expect(text).not.toContain('Previous Payee');
    expect(rowCount(root)).toBe(1);
  });
});

describe('MonthGroup lending rows', () => {
  it('renders lending rows after payment rows with a Lended tag', () => {
    const now = new Date(2026, 9, 20);
    const onLendingPress = jest.fn();
    const lending = makeLending({
      lentAt: new Date(2026, 9, 8, 10, 0).getTime(),
    });

    const root = render(
      <MonthGroup
        year={2026}
        month={9}
        payments={[makePayment({ id: 'p-1', amountPaise: 10000 })]}
        lendings={[lending]}
        now={now}
        defaultOpen
        onRowPress={() => {}}
        onLendingPress={onLendingPress}
      />,
    );

    const rows = root.root.findAllByType(PayRow);
    expect(rows).toHaveLength(2);
    expect(rows[0].props.name).toBe('Alice');
    expect(rows[1].props.name).toBe('Asha');
    expect(rows[1].props.amountPaise).toBe(50000);
    expect(rows[1].props.status).toBe('Lended');
    expect(rows[1].props.date).toBe(dateLabel(new Date(lending.lentAt), now));

    const text = allText(root);
    expect(text).toContain('Lended');
    // The month spend still counts payments only.
    expect(text).toContain('Spent ₹100');
    expect(text).not.toContain('Spent ₹600');

    act(() => {
      rows[1].props.onPress();
    });
    expect(onLendingPress).toHaveBeenCalledWith(lending);
  });
});

describe('History lending rows', () => {
  it('renders lending rows in their lentAt month groups', async () => {
    setPaymentsSeed([
      makePayment({
        id: 'p-1',
        payeeName: 'Alice',
        amountPaise: 10000,
        createdAt: new Date(2026, 9, 5, 10, 0).getTime(),
      }),
    ]);
    mockLoadLendings.mockResolvedValue([
      makeLending({
        id: 'l-oct',
        borrowerName: 'Asha',
        amountPaise: 50000,
        lentAt: new Date(2026, 9, 8, 10, 0).getTime(),
      }),
      makeLending({
        id: 'l-sep',
        borrowerName: 'Ravi',
        amountPaise: 30000,
        lentAt: new Date(2026, 8, 20, 10, 0).getTime(),
      }),
    ]);

    const root = await renderScreenAsync(<HistoryScreen />);
    let text = allText(root);

    expect(text).toContain('October 2026');
    expect(text).toContain('Asha');
    expect(text).toContain('₹500');
    expect(text).toContain('Lended');
    expect(text).toContain('Spent ₹100');
    // September has a header but starts collapsed.
    expect(text).toContain('September 2026');
    expect(text).not.toContain('Ravi');

    pressHeaderAt(root, 1);
    text = allText(root);
    expect(text).toContain('Ravi');
    expect(text).toContain('₹300');
    // September has no payments, so its spend stays zero.
    expect(text).toContain('Spent ₹0');
    expect(text).not.toContain('Spent ₹300');
  });

  it('opens /lending when a lending row is tapped', async () => {
    mockLoadLendings.mockResolvedValue([
      makeLending({
        id: 'l-oct',
        borrowerName: 'Asha',
        amountPaise: 50000,
        lentAt: new Date(2026, 9, 8, 10, 0).getTime(),
      }),
    ]);

    const root = await renderScreenAsync(<HistoryScreen />);
    const row = root.root
      .findAllByType(PayRow)
      .find((node: any) => node.props.name === 'Asha');
    expect(row).toBeTruthy();

    act(() => {
      row.props.onPress();
    });
    expect(mockPush).toHaveBeenCalledWith('/lending');
  });

  it('keeps lending rows and month totals when a search filter is applied', async () => {
    const now = new Date(2026, 9, 5, 10, 0).getTime();
    setPaymentsSeed([
      makePayment({ id: 'p-1', payeeName: 'Alice', amountPaise: 10000, createdAt: now }),
      makePayment({ id: 'p-2', payeeName: 'Bob', amountPaise: 20000, createdAt: now }),
    ]);
    mockLoadLendings.mockResolvedValue([
      makeLending({
        id: 'l-oct',
        borrowerName: 'Asha',
        amountPaise: 50000,
        lentAt: new Date(2026, 9, 8, 10, 0).getTime(),
      }),
    ]);

    const root = await renderScreenAsync(<HistoryScreen />);
    expect(allText(root)).toContain('Spent ₹300');

    const search = findSearchInput(root);
    expect(search).toBeTruthy();
    act(() => {
      search.props.onChangeText('Alice');
    });

    const text = allText(root);
    expect(text).not.toContain('Bob');
    // Month totals and lending rows ignore the payment filter.
    expect(text).toContain('Spent ₹300');
    expect(text).toContain('Asha');
    expect(text).toContain('₹500');
  });
});
