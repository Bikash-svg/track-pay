import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { StyleSheet, ToastAndroid } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../../ui/useTheme';
import { copy } from '../../../ui/copy';
import RecordRepaymentAmountPage from '../../../../app/lending/repayment/amount';
import type { LendingRecord } from '../../../data/lending';

const mockLoadLendings = jest.fn();
const mockRecordBorrowerRepayment = jest.fn();
const mockBack = jest.fn();
const mockPush = jest.fn();
const mockReplace = jest.fn();

jest.mock('../../../data/lending', () => ({
  loadLendings: () => mockLoadLendings(),
  recordBorrowerRepayment: (...args: any[]) =>
    mockRecordBorrowerRepayment(...args),
}));

jest.mock('expo-router', () => ({
  router: {
    back: (...args: any[]) => mockBack(...args),
    push: (...args: any[]) => mockPush(...args),
    replace: (...args: any[]) => mockReplace(...args),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => ({ name: 'Yoyo' }),
}));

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
  makeRecord({
    id: 'r1',
    amountPaise: 50000,
    repaidPaise: 10000,
    lentAt: DAY - 2000,
  }),
  makeRecord({ id: 'r2', amountPaise: 1500, repaidPaise: 0, lentAt: DAY }),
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

function pressKey(root: any, label: string) {
  const button = findButton(root, label);
  expect(button).toBeDefined();
  act(() => {
    button.props.onPress();
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockLoadLendings.mockReset();
  mockLoadLendings.mockResolvedValue(BASE);
  mockRecordBorrowerRepayment.mockResolvedValue(undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('A 10.5c RepaymentAmount route', () => {
  it('renders AmountStep titled + Add paid amount and close returns back', async () => {
    const root = await renderAsync(<RecordRepaymentAmountPage />);
    const text = allText(root);

    expect(text).toContain(copy.lending.addPaidAmount);
    expect(findByTestID(root, 'amount-display-card')).toBeTruthy();
    expect(findByTestID(root, 'calculator-key-1')).toBeTruthy();

    const close = findButton(root, copy.close);
    expect(close).toBeTruthy();
    expect(StyleSheet.flatten(close.props.style).width).toBeGreaterThanOrEqual(44);
    act(() => {
      close.props.onPress();
    });
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('accepting 20 x 10 applies FIFO recordBorrowerRepayment(records, 20000) and returns back', async () => {
    const root = await renderAsync(<RecordRepaymentAmountPage />);

    for (const key of ['2', '0', 'x', '1', '0']) {
      pressKey(root, key);
    }
    expect(allText(root)).toContain('₹20.00 x 10');
    const result = findByTestID(root, 'amount-result');
    expect(result).toBeTruthy();
    expect(result.props.accessibilityLabel).toBe(
      copy.acceptResult('₹200.00'),
    );
    act(() => {
      result.props.onPress();
    });

    const add = findButton(root, copy.add);
    expect(add).toBeTruthy();
    await act(async () => {
      add.props.onPress();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(mockRecordBorrowerRepayment).toHaveBeenCalledWith(
      expect.any(Array),
      20000,
    );
    const recordsArg = mockRecordBorrowerRepayment.mock.calls[0][0];
    expect(recordsArg.map((record: LendingRecord) => record.id)).toEqual([
      'r1',
      'r2',
    ]);
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('amount above total pending shows repayInvalid toast and saves nothing', async () => {
    const showSpy = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => {});
    const root = await renderAsync(<RecordRepaymentAmountPage />);

    for (const key of ['5', '0', '0', '0']) {
      pressKey(root, key);
    }
    const add = findButton(root, copy.add);
    expect(add).toBeTruthy();
    await act(async () => {
      add.props.onPress();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(showSpy).toHaveBeenCalledWith(
      copy.lending.repayInvalid,
      ToastAndroid.SHORT,
    );
    expect(mockRecordBorrowerRepayment).not.toHaveBeenCalled();
    expect(mockBack).not.toHaveBeenCalled();
  });

  it('returns back when the borrower is not found', async () => {
    mockLoadLendings.mockResolvedValue([]);
    await renderAsync(<RecordRepaymentAmountPage />);
    expect(mockBack).toHaveBeenCalledTimes(1);
  });
});
