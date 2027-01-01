import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { Alert, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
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
import { copy } from '../../../ui/copy';
import { light, borderWidth, radii, spacing } from '../../../ui/theme';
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

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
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
    const current = new Date(
      now.getFullYear(),
      now.getMonth(),
      Math.min(10, now.getDate()),
    );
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

function findPressable(root: any, testID: string) {
  return root.root.findAll(
    (n: any) => n.props?.testID === testID && typeof n.props?.onPress === 'function',
    { deep: true },
  )[0];
}

function nodeText(value: any): string {
  if (value == null || typeof value === 'boolean') return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.map(nodeText).join('');
  return nodeText(value.props?.children);
}

function badgeText(root: any, id: string): string | null {
  const badge = root.root.findAll(
    (n: any) => n.props?.testID === `history-row-badge-${id}`,
    { deep: true },
  )[0];
  return badge ? nodeText(badge) : null;
}

describe('A 6.6 History multi-select', () => {
  const oct = new Date(2026, 9, 5, 10, 0).getTime();
  const sep = new Date(2026, 8, 5, 10, 0).getTime();

  it('long-press selects the row and shows its selection number', async () => {
    setPaymentsSeed([
      makePayment({ id: 'p-1', payeeName: 'Alice', createdAt: oct }),
      makePayment({ id: 'p-2', payeeName: 'Bob', createdAt: oct }),
    ]);

    const root = await renderScreenAsync(<HistoryScreen />);
    expect(badgeText(root, 'p-2')).toBeNull();

    const row = findPressable(root, 'history-row-p-2');
    expect(row).toBeTruthy();
    act(() => {
      row.props.onLongPress();
    });

    expect(badgeText(root, 'p-2')).toBe('1');
    expect(allText(root)).toContain(copy.historySelectedCount(1));
    // Selecting never opens the edit dialog.
    expect(allText(root)).not.toContain('Edit Payment');
  });

  it('Select all selects only that month, and Cancel all clears it', async () => {
    setPaymentsSeed([
      makePayment({ id: 'p-1', payeeName: 'Alice', createdAt: oct }),
      makePayment({ id: 'p-2', payeeName: 'Bob', createdAt: oct }),
      makePayment({ id: 'p-3', payeeName: 'Carol', createdAt: sep }),
    ]);

    const root = await renderScreenAsync(<HistoryScreen />);
    pressHeaderAt(root, 1); // open September

    const octButton = findPressable(root, 'month-select-all-2026-9');
    expect(octButton.props.accessibilityLabel).toBe(copy.historySelectAll);
    act(() => {
      octButton.props.onPress();
    });

    expect(badgeText(root, 'p-1')).toBe('1');
    expect(badgeText(root, 'p-2')).toBe('2');
    expect(badgeText(root, 'p-3')).toBeNull();

    const cancelButton = findPressable(root, 'month-select-all-2026-9');
    expect(cancelButton.props.accessibilityLabel).toBe(copy.historyCancelAll);
    act(() => {
      cancelButton.props.onPress();
    });

    expect(badgeText(root, 'p-1')).toBeNull();
    expect(badgeText(root, 'p-2')).toBeNull();
    expect(badgeText(root, 'p-3')).toBeNull();
  });

  it('Delete selected asks with the count and removes exactly those rows', async () => {
    setPaymentsSeed([
      makePayment({ id: 'p-1', payeeName: 'Alice', createdAt: oct }),
      makePayment({ id: 'p-2', payeeName: 'Bob', createdAt: oct }),
      makePayment({ id: 'p-3', payeeName: 'Carol', createdAt: sep }),
    ]);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((() => {}) as any);

    const root = await renderScreenAsync(<HistoryScreen />);
    pressHeaderAt(root, 1);
    const row = findPressable(root, 'history-row-p-2');
    act(() => {
      row.props.onLongPress();
    });

    const del = root.root.findAll(
      (n: any) =>
        n.props?.accessibilityLabel === copy.historyDeleteSelected &&
        typeof n.props?.onPress === 'function',
      { deep: true },
    )[0];
    expect(del).toBeTruthy();
    act(() => {
      del.props.onPress();
    });

    expect(alertSpy).toHaveBeenCalledTimes(1);
    const [title, , buttons] = alertSpy.mock.calls[0] as any[];
    expect(title).toBe(copy.historyDeleteSelectedConfirm(1));
    const confirm = buttons.find((b: any) => b.text === copy.delete);
    expect(confirm).toBeTruthy();
    await act(async () => {
      await confirm.onPress();
    });

    const text = allText(root);
    expect(text).toContain('Alice');
    expect(text).toContain('Carol');
    expect(text).not.toContain('Bob');
    expect(badgeText(root, 'p-2')).toBeNull();
    alertSpy.mockRestore();
  });

  it('keeps full month totals and filters while selecting', async () => {
    setPaymentsSeed([
      makePayment({ id: 'p-1', payeeName: 'Alice', amountPaise: 10000, createdAt: oct }),
      makePayment({ id: 'p-2', payeeName: 'Bob', amountPaise: 20000, createdAt: oct }),
    ]);

    const root = await renderScreenAsync(<HistoryScreen />);
    act(() => {
      findPressable(root, 'history-row-p-1').props.onLongPress();
    });
    expect(allText(root)).toContain('Spent ₹300');

    const search = findSearchInput(root);
    act(() => {
      search.props.onChangeText('Alice');
    });
    expect(allText(root)).toContain('Spent ₹300');
    expect(allText(root)).not.toContain('Bob');
  });
});

describe('A 6.6a bottom selection pod', () => {
  const oct = new Date(2026, 9, 5, 10, 0).getTime();

  async function renderWithBottomInset(bottom: number) {
    let root: any;
    await act(async () => {
      root = create(
        <NavigationContext.Provider value={{} as any}>
          <SafeAreaProvider
            initialMetrics={{
              frame: { x: 0, y: 0, width: 392, height: 844 },
              insets: { top: 24, right: 0, bottom, left: 0 },
            }}
          >
            <ThemeProvider>
              <PaymentsProvider>
                <DialogProvider><HistoryScreen /></DialogProvider>
              </PaymentsProvider>
            </ThemeProvider>
          </SafeAreaProvider>
        </NavigationContext.Provider>,
      );
    });
    return root;
  }

  function findPod(root: any) {
    return root.root.findAll(
      (n: any) => {
        if (n.type !== 'View') return false;
        const style = StyleSheet.flatten(n.props?.style) as any;
        if (style?.position !== 'absolute' || typeof style?.bottom !== 'number') return false;
        const text = nodeText(n);
        return (
          text.includes(copy.historyCancelSelection) &&
          text.includes(copy.historyDeleteSelected)
        );
      },
      { deep: true },
    )[0];
  }

  function buttonIn(pod: any, label: string) {
    return pod.findAll(
      (n: any) => n.props?.accessibilityLabel === label && typeof n.props?.onPress === 'function',
      { deep: true },
    )[0];
  }

  it('floats the selection controls in a bottom pod, outside the scrolling list', async () => {
    setPaymentsSeed([
      makePayment({ id: 'p-1', payeeName: 'Alice', createdAt: oct }),
      makePayment({ id: 'p-2', payeeName: 'Bob', createdAt: oct }),
    ]);

    const root = await renderWithBottomInset(24);
    expect(findPod(root)).toBeUndefined();

    act(() => {
      findPressable(root, 'history-row-p-2').props.onLongPress();
    });

    const pod = findPod(root);
    expect(pod).toBeTruthy();
    const style = StyleSheet.flatten(pod.props.style) as any;
    expect(style.position).toBe('absolute');
    expect(style.bottom).toBe(24 + spacing.md);
    expect(style.backgroundColor).toBe(light.card);
    expect(style.borderWidth).toBe(borderWidth.thick);
    expect(style.borderRadius).toBe(radii.md);
    expect(style.padding).toBe(spacing.md);

    // The pod is a sibling of the Screen, not a child of its ScrollView, so
    // it stays pinned while the list scrolls.
    const ancestors: any[] = [];
    let parent = pod.parent;
    while (parent) {
      ancestors.push(parent);
      parent = parent.parent;
    }
    expect(ancestors.some((n: any) => n.props?.contentContainerStyle)).toBe(false);

    // Part 0 sketch layout: count inside the pod as the first row, above the
    // two equal-width buttons. The count is no longer at the top of History.
    const countTexts = root.root.findAll(
      (n: any) => n.type === 'Text' && nodeText(n) === copy.historySelectedCount(1),
      { deep: true },
    );
    expect(countTexts).toHaveLength(1);
    expect(pod.findAll((n: any) => n === countTexts[0], { deep: true }).length).toBe(1);
    const podTexts = pod.findAll((n: any) => n.type === 'Text', { deep: true }).map((n: any) => nodeText(n));
    expect(podTexts.indexOf(copy.historySelectedCount(1))).toBeGreaterThanOrEqual(0);
    expect(podTexts.indexOf(copy.historySelectedCount(1))).toBeLessThan(
      podTexts.indexOf(copy.historyCancelSelection),
    );

    const podButtons = pod.findAll(
      (n: any) =>
        n.props?.accessibilityRole === 'button' && typeof n.props?.onPress === 'function',
      { deep: true },
    );
    expect(podButtons).toHaveLength(2);
    for (const btn of podButtons) {
      expect(StyleSheet.flatten(btn.props.style).flex).toBe(1);
      let cursor = btn.parent;
      let rowDir: string | undefined;
      while (cursor) {
        const s = StyleSheet.flatten(cursor.props?.style) as any;
        if (s?.flexDirection === 'row') {
          rowDir = s.flexDirection;
          break;
        }
        cursor = cursor.parent;
      }
      expect(rowDir).toBe('row');
    }
    expect(buttonIn(pod, copy.historyCancelSelection)).toBeTruthy();
    expect(buttonIn(pod, copy.historyDeleteSelected)).toBeTruthy();

    act(() => {
      buttonIn(pod, copy.historyCancelSelection).props.onPress();
    });
    expect(findPod(root)).toBeUndefined();
  });

  it('Delete selected in the pod keeps the count-confirmed deletion', async () => {
    setPaymentsSeed([
      makePayment({ id: 'p-1', payeeName: 'Alice', createdAt: oct }),
      makePayment({ id: 'p-2', payeeName: 'Bob', createdAt: oct }),
    ]);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((() => {}) as any);

    const root = await renderWithBottomInset(0);
    act(() => {
      findPressable(root, 'history-row-p-2').props.onLongPress();
    });

    const pod = findPod(root);
    expect(StyleSheet.flatten(pod.props.style).bottom).toBe(spacing.md);
    expect(nodeText(pod)).toContain(copy.historySelectedCount(1));
    expect(
      root.root.findAll(
        (n: any) => n.type === 'Text' && nodeText(n) === copy.historySelectedCount(1),
        { deep: true },
      ),
    ).toHaveLength(1);
    expect(
      pod.findAll(
        (n: any) =>
          n.props?.accessibilityRole === 'button' && typeof n.props?.onPress === 'function',
        { deep: true },
      ),
    ).toHaveLength(2);
    act(() => {
      buttonIn(pod, copy.historyDeleteSelected).props.onPress();
    });

    expect(alertSpy).toHaveBeenCalledTimes(1);
    const [title, , buttons] = alertSpy.mock.calls[0] as any[];
    expect(title).toBe(copy.historyDeleteSelectedConfirm(1));
    const confirm = buttons.find((b: any) => b.text === copy.delete);
    await act(async () => {
      await confirm.onPress();
    });

    const text = allText(root);
    expect(text).toContain('Alice');
    expect(text).not.toContain('Bob');
    expect(findPod(root)).toBeUndefined();
    alertSpy.mockRestore();
  });
});
