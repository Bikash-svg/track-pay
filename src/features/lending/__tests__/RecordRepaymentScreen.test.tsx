import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { ScrollView, StyleSheet, ToastAndroid } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as fs from 'fs';
import * as path from 'path';
import { ThemeProvider } from '../../../ui/useTheme';
import { RecordRepaymentScreen } from '../RecordRepaymentScreen';
import { copy } from '../../../ui/copy';
import { formatMoney } from '../../../ui/Money';
import { layout, spacing } from '../../../ui/theme';
import type { LendingRecord } from '../../../data/lending';

const mockLoadLendings = jest.fn();
const mockRecordRepayment = jest.fn();
const mockRecordBorrowerRepayment = jest.fn();
const mockBack = jest.fn();
const mockPush = jest.fn();
const mockReplace = jest.fn();

jest.mock('../../../data/lending', () => ({
  loadLendings: () => mockLoadLendings(),
  recordRepayment: (...args: any[]) => mockRecordRepayment(...args),
  recordBorrowerRepayment: (...args: any[]) =>
    mockRecordBorrowerRepayment(...args),
  updateLending: jest.fn(),
  deleteLending: jest.fn(),
}));

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    router: {
      back: (...args: any[]) => mockBack(...args),
      push: (...args: any[]) => mockPush(...args),
      replace: (...args: any[]) => mockReplace(...args),
      canGoBack: () => true,
    },
    useFocusEffect: (cb: any) => {
      React.useEffect(() => {
        if (typeof cb !== 'function') return undefined;
        return cb();
      }, [cb]);
    },
    useLocalSearchParams: () => ({ name: 'Yoyo' }),
  };
});

const DAY = new Date(2026, 11, 27, 10, 0).getTime();

function makeRecord(overrides: Partial<LendingRecord>): LendingRecord {
  return {
    id: 'r',
    borrowerName: 'Yoyo',
    amountPaise: 100,
    repaidPaise: 0,
    lentAt: DAY,
    note: null,
    createdAt: DAY,
    updatedAt: DAY,
    repayments: [],
    ...overrides,
  };
}

const BASE: LendingRecord[] = [
  makeRecord({ id: 'a', amountPaise: 100, repaidPaise: 100, lentAt: DAY }),
  makeRecord({ id: 'b', amountPaise: 1500, repaidPaise: 0, lentAt: DAY + 1000 }),
  makeRecord({ id: 'c', amountPaise: 2000, repaidPaise: 0, lentAt: DAY + 2000 }),
];

function wrap(node: React.ReactNode) {
  return (
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 392, height: 844 },
        insets: { top: 24, right: 0, bottom: 0, left: 0 },
      }}
    >
      <ThemeProvider>{node}</ThemeProvider>
    </SafeAreaProvider>
  );
}

async function renderAsync(node: React.ReactNode) {
  let root: any;
  await act(async () => {
    root = create(wrap(node));
  });
  await act(async () => {
    await Promise.resolve();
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

function findButton(root: any, accessibilityLabel: string) {
  return root.root.findAll(
    (node: any) =>
      typeof node.props?.onPress === 'function' &&
      node.props?.accessibilityRole === 'button' &&
      node.props?.accessibilityLabel === accessibilityLabel,
    { deep: true },
  )[0];
}

function findByTestID(root: any, testID: string) {
  return root.root.findAll(
    (node: any) => node.props?.testID === testID,
    { deep: true },
  )[0];
}

beforeEach(() => {
  jest.clearAllMocks();
  mockLoadLendings.mockReset();
  mockLoadLendings.mockResolvedValue(BASE);
  mockRecordRepayment.mockResolvedValue(null);
  mockRecordBorrowerRepayment.mockResolvedValue(undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('A 10.5b RecordRepaymentScreen', () => {
  it('shows header, token tab, summary (repaidOf, dueMoney), Entries / unpaid and full-width pods', async () => {
    const { FolderCard } = require('../../../ui/FolderCard');
    const root = await renderAsync(<RecordRepaymentScreen name="Yoyo" />);
    const text = allText(root);
    const json = JSON.stringify(root.toJSON());

    expect(text).toContain(copy.lending.recordRepayment);
    expect(findButton(root, copy.pending.back)).toBeTruthy();
    const collapse = findByTestID(root, 'repay-collapse');
    expect(collapse).toBeTruthy();
    expect(StyleSheet.flatten(collapse.props.style).minHeight).toBeGreaterThanOrEqual(44);

    const folder = root.root.findAll((node: any) => node.type === FolderCard, { deep: true });
    expect(folder.length).toBeGreaterThan(0);
    expect(text).toContain('YO');
    expect(text).toContain('Yoyo');
    expect(text).toContain(copy.lending.repaidOf(3, formatMoney(100), formatMoney(3600)));
    expect(text).toContain(copy.lending.dueMoney(formatMoney(3500)));
    expect(text).toContain(copy.lending.entries);
    expect(text).toContain(copy.lending.unpaid(2));

    expect(text).toContain(copy.lending.settled);
    expect(text).toContain(copy.lending.paid);
    expect(findByTestID(root, 'repay-paid-0')).toBeUndefined();
    const paid1 = findByTestID(root, 'repay-paid-1');
    const paid2 = findByTestID(root, 'repay-paid-2');
    expect(paid1).toBeTruthy();
    expect(paid2).toBeTruthy();
    expect(StyleSheet.flatten(paid1.props.style).minHeight).toBeGreaterThanOrEqual(44);

    const podScroller = root.root
      .findAllByType(ScrollView)
      .find(
        (node: any) =>
          node.props?.keyboardShouldPersistTaps === 'handled' &&
          node.props?.contentContainerStyle?.gap === spacing.sm,
      );
    expect(podScroller).toBeDefined();
    expect(StyleSheet.flatten(podScroller!.props.style).flex).toBe(1);
    expect(
      podScroller!.findAll(
        (node: any) =>
          typeof node.props?.testID === 'string' &&
          node.props.testID.startsWith('repay-paid-'),
        { deep: true },
      ).length,
    ).toBeGreaterThanOrEqual(2);
    expect(json).toContain(formatMoney(3600));
  });

  it('back and collapse buttons return to Lending History', async () => {
    const root = await renderAsync(<RecordRepaymentScreen name="Yoyo" />);
    act(() => {
      findButton(root, copy.pending.back).props.onPress();
    });
    expect(mockBack).toHaveBeenCalledTimes(1);
    act(() => {
      findByTestID(root, 'repay-collapse').props.onPress();
    });
    expect(mockBack).toHaveBeenCalledTimes(2);
  });

  it('Mark paid settles one borrow and refreshes stats/pods in place', async () => {
    const updated = BASE.map((record) =>
      record.id === 'b'
        ? {
            ...record,
            repaidPaise: 1500,
            repayments: [
              { id: 'rp', amountPaise: 1500, repaidAt: DAY, note: null },
            ],
          }
        : record,
    );
    mockLoadLendings.mockReset();
    mockLoadLendings.mockResolvedValueOnce(BASE).mockResolvedValue(updated);
    const root = await renderAsync(<RecordRepaymentScreen name="Yoyo" />);

    await act(async () => {
      await findByTestID(root, 'repay-paid-1').props.onPress();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(mockRecordRepayment).toHaveBeenCalledWith('b', 1500);
    expect(mockLoadLendings.mock.calls.length).toBeGreaterThan(1);
    const text = allText(root);
    expect(text).toContain(copy.lending.repaidOf(44, formatMoney(1600), formatMoney(3600)));
    expect(text).toContain(copy.lending.unpaid(1));
    expect(text).toContain(copy.lending.settled);
  });

  it('has no inline AmountField/Save and + Add paid amount routes to the calculator', async () => {
    const root = await renderAsync(<RecordRepaymentScreen name="Yoyo" />);
    expect(findButton(root, copy.save)).toBeUndefined();
    expect(
      root.root.findAll(
        (node: any) =>
          node.props?.accessibilityLabel === copy.amount &&
          typeof node.props?.onChangeText === 'function',
        { deep: true },
      ),
    ).toHaveLength(0);

    const add = findByTestID(root, 'screen-add-paid-amount');
    expect(add).toBeTruthy();
    expect(StyleSheet.flatten(add.props.style).minHeight).toBeGreaterThanOrEqual(44);
    act(() => {
      add.props.onPress();
    });
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/lending/repayment/amount',
      params: { name: 'Yoyo' },
    });
    expect(mockRecordBorrowerRepayment).not.toHaveBeenCalled();
  });

  it('Cancel returns to Lending History', async () => {
    const root = await renderAsync(<RecordRepaymentScreen name="Yoyo" />);
    const cancel = findByTestID(root, 'screen-cancel');
    expect(cancel).toBeTruthy();
    expect(StyleSheet.flatten(cancel.props.style).minHeight).toBeGreaterThanOrEqual(44);
    act(() => {
      cancel.props.onPress();
    });
    expect(mockBack).toHaveBeenCalled();
  });

  it('uses tokens only, with no raw hex colours in the repayment UI files', () => {
    const files = [
      'src/features/lending/RecordRepaymentDialog.tsx',
      'src/features/lending/RecordRepaymentScreen.tsx',
      'app/lending/repayment.tsx',
      'app/lending/repayment/amount.tsx',
    ];
    for (const file of files) {
      const src = fs.readFileSync(path.join(process.cwd(), file), 'utf8');
      expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    }
  });
});
