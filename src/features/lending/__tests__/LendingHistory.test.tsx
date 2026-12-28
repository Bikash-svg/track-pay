import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { Alert, Modal, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as fs from 'fs';
import * as path from 'path';
import { ThemeProvider } from '../../../ui/useTheme';
import { LendingHistory } from '../LendingHistory';
import { copy } from '../../../ui/copy';
import { layout, spacing } from '../../../ui/theme';
import { formatMoney } from '../../../ui/Money';
import type { LendingRecord } from '../../../data/lending';

const mockLoadLendings = jest.fn();
const mockRecordRepayment = jest.fn();
const mockRecordBorrowerRepayment = jest.fn();
const mockUpdateLending = jest.fn();
const mockDeleteLending = jest.fn();
const mockOpen = jest.fn();
const mockClose = jest.fn();
const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();

jest.mock('../../../data/lending', () => ({
  loadLendings: () => mockLoadLendings(),
  recordRepayment: (...args: any[]) => mockRecordRepayment(...args),
  recordBorrowerRepayment: (...args: any[]) =>
    mockRecordBorrowerRepayment(...args),
  updateLending: (...args: any[]) => mockUpdateLending(...args),
  deleteLending: (...args: any[]) => mockDeleteLending(...args),
}));

jest.mock('../../../ui/DialogProvider', () => ({
  useDialog: () => ({ open: mockOpen, close: mockClose, visible: false }),
}));

jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  const MockDateTimePicker = (props: any) => React.createElement('DateTimePicker', props);
  return { __esModule: true, default: MockDateTimePicker };
});

jest.mock('expo-router', () => ({
  router: {
    push: (...args: any[]) => mockPush(...args),
    back: (...args: any[]) => mockBack(...args),
    replace: (...args: any[]) => mockReplace(...args),
    canGoBack: () => true,
  },
  useFocusEffect: (cb: any) => {
    if (typeof cb === 'function') cb();
  },
  useLocalSearchParams: () => ({ name: 'Rohan Mehta' }),
}));

const LENT_CONCERT = new Date(2026, 4, 11, 10, 0).getTime();
const LENT_CAB = new Date(2026, 4, 6, 10, 0).getTime();
const LENT_COFFEE = new Date(2026, 4, 2, 10, 0).getTime();
const REPAID_AT = new Date(2026, 4, 14, 10, 0).getTime();

function makeRecord(overrides: Partial<LendingRecord> = {}): LendingRecord {
  return {
    id: 'r1',
    borrowerName: 'Rohan Mehta',
    amountPaise: 150000,
    repaidPaise: 50000,
    note: 'Concert tickets',
    lentAt: LENT_CONCERT,
    createdAt: LENT_CONCERT,
    updatedAt: REPAID_AT,
    repayments: [
      { id: 'p1', amountPaise: 50000, repaidAt: REPAID_AT, note: 'Dinner split' },
    ],
    ...overrides,
  };
}

const RECORDS: LendingRecord[] = [
  makeRecord(),
  makeRecord({
    id: 'r2',
    amountPaise: 100000,
    repaidPaise: 0,
    note: 'Cab & fuel',
    lentAt: LENT_CAB,
    repayments: [],
  }),
  makeRecord({
    id: 'r3',
    amountPaise: 50000,
    repaidPaise: 50000,
    note: 'Coffee & snacks',
    lentAt: LENT_COFFEE,
    repayments: [],
  }),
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
  await act(async () => {});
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

function formatDayMonth(ms: number): string {
  return new Date(ms).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

function formatSince(ms: number): string {
  return new Date(ms).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockLoadLendings.mockResolvedValue(RECORDS);
  mockRecordRepayment.mockResolvedValue(null);
  mockRecordBorrowerRepayment.mockResolvedValue(undefined);
  mockUpdateLending.mockResolvedValue(null);
  mockDeleteLending.mockResolvedValue(undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('A 10.4 LendingHistory', () => {
  it('shows header, summary card with stats/progress and actions', async () => {
    const { FolderCard } = require('../../../ui/FolderCard');
    const root = await renderAsync(<LendingHistory name="Rohan Mehta" />);
    const text = allText(root);
    const json = JSON.stringify(root.toJSON());

    expect(text).toContain(copy.lending.historyTitle);
    expect(text).toContain(copy.lending.repaidPercent(33));
    expect(text).toContain('RM');
    expect(text).toContain('Rohan Mehta');
    expect(text).toContain(copy.lending.sinceEntries(formatSince(LENT_COFFEE), 4));

    expect(text).toContain(copy.lending.lent);
    expect(text).toContain(copy.lending.returned);
    expect(text).toContain(copy.lending.pending);
    expect(json).toContain(formatMoney(300000));
    expect(json).toContain(formatMoney(100000));
    expect(json).toContain(formatMoney(200000));

    const folder = root.root.findAll((node: any) => node.type === FolderCard, { deep: true });
    expect(folder.length).toBeGreaterThan(0);
    const progress = findByTestID(root, 'lending-history-progress');
    expect(progress).toBeTruthy();
    expect(StyleSheet.flatten(progress.props.style).width).toBe('33%');

    expect(findButton(root, copy.lending.recordRepayment)).toBeTruthy();
    expect(findButton(root, copy.lending.edit)).toBeTruthy();
    expect(findButton(root, copy.lending.delete)).toBeTruthy();
  });

  it('renders the sorted activity log with lent and repayment rows and no invented source', async () => {
    const root = await renderAsync(<LendingHistory name="Rohan Mehta" />);
    const text = allText(root);
    const json = JSON.stringify(root.toJSON());

    expect(text).toContain(copy.lending.activityLog);
    expect(text).toContain('May 2026');

    expect(text).toContain(copy.lending.repaymentReceived);
    expect(text).toContain(copy.lending.repaid);
    expect(text).toContain(`+${formatMoney(50000)}`);
    expect(text).toContain('Dinner split');
    expect(text).toContain(formatDayMonth(REPAID_AT));

    expect(text).toContain(`${copy.lending.lent} · Concert tickets`);
    expect(text).toContain(`${copy.lending.lent} · Cab & fuel`);
    expect(text).toContain(`${copy.lending.lent} · Coffee & snacks`);
    expect(text).toContain(formatDayMonth(LENT_CONCERT));
    expect(text).toContain(formatDayMonth(LENT_CAB));
    expect(text).toContain(formatDayMonth(LENT_COFFEE));
    expect(text).toContain(formatMoney(150000));
    expect(text).toContain(formatMoney(100000));
    expect(text).toContain(formatMoney(50000));
    expect(text).toContain(copy.lending.pending);
    expect(text).toContain(copy.lending.settled);

    expect(text.indexOf(copy.lending.repaymentReceived)).toBeLessThan(
      text.indexOf(`${copy.lending.lent} · Concert tickets`),
    );
    expect(text.indexOf(`${copy.lending.lent} · Concert tickets`)).toBeLessThan(
      text.indexOf(`${copy.lending.lent} · Cab & fuel`),
    );
    expect(text.indexOf(`${copy.lending.lent} · Cab & fuel`)).toBeLessThan(
      text.indexOf(`${copy.lending.lent} · Coffee & snacks`),
    );

    expect(json).not.toMatch(/\bGPay\b|\bPhonePe\b|\bUPI\b|\bCash\b/);
  });

  it('Record repayment opens its own Modal (not shared Dialog) with title, due subtitle, expand/close and oldest-first pods', async () => {
    const root = await renderAsync(<LendingHistory name="Rohan Mehta" />);
    act(() => {
      findButton(root, copy.lending.recordRepayment).props.onPress();
    });
    // Record repayment must not go through the shared Dialog shell.
    expect(mockOpen).not.toHaveBeenCalled();
    expect(findByTestID(root, 'dialog')).toBeUndefined();
    const modals = root.root.findAllByType(Modal);
    expect(modals).toHaveLength(1);
    expect(modals[0].props.visible).toBe(true);
    expect(modals[0].props.transparent).toBe(true);
    expect(modals[0].props.animationType).toBe('none');
    expect(modals[0].props.accessibilityViewIsModal).toBe(true);
    expect(typeof modals[0].props.onRequestClose).toBe('function');

    const text = allText(root);
    expect(text).toContain(copy.lending.recordRepayment);
    expect(text).toContain(
      copy.lending.dueSubtitle('Rohan Mehta', formatMoney(200000)),
    );
    expect(text.indexOf('2 May 2026')).toBeLessThan(text.indexOf('6 May 2026'));
    expect(text.indexOf('6 May 2026')).toBeLessThan(text.indexOf('11 May 2026'));

    const expand = findByTestID(root, 'repay-expand');
    const close = findByTestID(root, 'repay-close');
    expect(expand).toBeTruthy();
    expect(close).toBeTruthy();
    expect(StyleSheet.flatten(expand.props.style).minHeight).toBeGreaterThanOrEqual(44);
    expect(StyleSheet.flatten(close.props.style).minHeight).toBeGreaterThanOrEqual(44);
    // Only the mockup's repay-close is a close button; no second shell X.
    expect(
      root.root.findAll(
        (node: any) =>
          typeof node.props?.onPress === 'function' &&
          node.props?.accessibilityLabel === copy.close,
        { deep: true },
      ),
    ).toHaveLength(1);
    expect(
      root.root.findAll(
        (node: any) =>
          typeof node.props?.onPress === 'function' &&
          node.props?.hitSlop !== undefined,
        { deep: true },
      ),
    ).toHaveLength(0);

    const narrow = root.root.findAll(
      (node: any) =>
        StyleSheet.flatten(node.props?.style)?.maxWidth === layout.contentMaxWidth,
      { deep: true },
    );
    expect(narrow).toHaveLength(0);
    const wide = root.root.findAll(
      (node: any) => {
        const style = StyleSheet.flatten(node.props?.style);
        return (
          style?.width === '100%' &&
          style?.maxHeight === '85%' &&
          style?.maxWidth === undefined &&
          style?.marginTop === spacing.xl
        );
      },
      { deep: true },
    );
    expect(wide.length).toBeGreaterThan(0);

    const scrollers = root.root.findAllByType(ScrollView);
    expect(scrollers).toHaveLength(1);
    const scroller = scrollers[0];
    expect(scroller.props.keyboardShouldPersistTaps).toBe('handled');
    expect(StyleSheet.flatten(scroller.props.style).width).toBe('100%');
    expect(
      Object.values(layout),
    ).toContain(StyleSheet.flatten(scroller.props.style).maxHeight);
    expect(scroller.props.contentContainerStyle).toEqual({
      gap: spacing.sm,
      paddingVertical: spacing.xs,
    });
    expect(
      scroller.findAll(
        (node: any) =>
          typeof node.props?.testID === 'string' &&
          node.props.testID.startsWith('repay-paid-'),
        { deep: true },
      ).length,
    ).toBeGreaterThanOrEqual(2);

    // Oldest (2 May) is settled: Settled pill, no Mark paid button.
    expect(text).toContain(copy.lending.settled);
    expect(findByTestID(root, 'repay-paid-0')).toBeUndefined();
    const paid1 = findByTestID(root, 'repay-paid-1');
    const paid2 = findByTestID(root, 'repay-paid-2');
    expect(paid1).toBeTruthy();
    expect(paid2).toBeTruthy();
    expect(StyleSheet.flatten(paid1.props.style).minHeight).toBeGreaterThanOrEqual(44);
    expect(text).toContain(copy.lending.paid);
    expect(findByTestID(root, 'repay-add-amount')).toBeTruthy();
    // No inline AmountField/Save in the card.
    expect(findButton(root, copy.save)).toBeUndefined();
    expect(
      root.root.findAll(
        (node: any) => node.props?.accessibilityLabel === copy.amount,
        { deep: true },
      ),
    ).toHaveLength(0);
  });

  it('expand closes the card and routes to the full-screen repayment page', async () => {
    const root = await renderAsync(<LendingHistory name="Rohan Mehta" />);
    act(() => {
      findButton(root, copy.lending.recordRepayment).props.onPress();
    });
    act(() => {
      findByTestID(root, 'repay-expand').props.onPress();
    });
    expect(findByTestID(root, 'repay-expand')).toBeUndefined();
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/lending/repayment',
      params: { name: 'Rohan Mehta' },
    });
    expect(mockClose).not.toHaveBeenCalled();
  });

  it('close button, Cancel and hardware back close the card', async () => {
    const root = await renderAsync(<LendingHistory name="Rohan Mehta" />);
    act(() => {
      findButton(root, copy.lending.recordRepayment).props.onPress();
    });
    act(() => {
      findByTestID(root, 'repay-close').props.onPress();
    });
    expect(findByTestID(root, 'repay-close')).toBeUndefined();

    act(() => {
      findButton(root, copy.lending.recordRepayment).props.onPress();
    });
    act(() => {
      findButton(root, copy.cancel).props.onPress();
    });
    expect(findByTestID(root, 'repay-close')).toBeUndefined();

    act(() => {
      findButton(root, copy.lending.recordRepayment).props.onPress();
    });
    act(() => {
      root.root.findAllByType(Modal)[0].props.onRequestClose();
    });
    expect(findByTestID(root, 'repay-close')).toBeUndefined();
    expect(mockClose).not.toHaveBeenCalled();
  });

  it('Mark paid settles one specific borrow, closes and refreshes', async () => {
    const root = await renderAsync(<LendingHistory name="Rohan Mehta" />);
    act(() => {
      findButton(root, copy.lending.recordRepayment).props.onPress();
    });

    await act(async () => {
      await findByTestID(root, 'repay-paid-1').props.onPress();
    });
    expect(mockRecordRepayment).toHaveBeenCalledWith('r2', 100000);
    expect(findByTestID(root, 'repay-close')).toBeUndefined();
    expect(mockLoadLendings.mock.calls.length).toBeGreaterThan(1);
  });

  it('+ Add paid amount closes the card and routes to the amount calculator', async () => {
    const root = await renderAsync(<LendingHistory name="Rohan Mehta" />);
    act(() => {
      findButton(root, copy.lending.recordRepayment).props.onPress();
    });
    const add = findByTestID(root, 'repay-add-amount');
    expect(StyleSheet.flatten(add.props.style).minHeight).toBeGreaterThanOrEqual(44);
    act(() => {
      add.props.onPress();
    });
    expect(findByTestID(root, 'repay-close')).toBeUndefined();
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/lending/repayment/amount',
      params: { name: 'Rohan Mehta' },
    });
    expect(mockRecordBorrowerRepayment).not.toHaveBeenCalled();
  });

  it('Add lending routes to /add-payment with lending preset and borrower', async () => {
    const root = await renderAsync(<LendingHistory name="Rohan Mehta" />);
    const add = findButton(root, copy.lending.add);
    expect(add).toBeTruthy();
    expect(StyleSheet.flatten(add.props.style).minHeight).toBeGreaterThanOrEqual(44);
    act(() => {
      add.props.onPress();
    });
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/add-payment',
      params: { lending: '1', borrower: 'Rohan Mehta' },
    });
  });

  it('Edit opens EditLendingDialog for the selected record and saves/refreshes', async () => {
    const root = await renderAsync(<LendingHistory name="Rohan Mehta" />);

    // Select the second lent row, then Edit uses it.
    const secondLoan = findByTestID(root, 'activity-lent-r2');
    expect(secondLoan).toBeTruthy();
    act(() => {
      secondLoan.props.onPress();
    });
    act(() => {
      findButton(root, copy.lending.edit).props.onPress();
    });
    expect(mockOpen).toHaveBeenCalledTimes(1);
    const dialog = mockOpen.mock.calls[0][0].children;
    expect(dialog.props.record.id).toBe('r2');

    const patch = { borrowerName: 'Rohan Mehta', amountPaise: 120000, lentAt: LENT_CAB, note: 'x' };
    await act(async () => {
      await dialog.props.onSaved(patch);
    });
    expect(mockUpdateLending).toHaveBeenCalledWith('r2', patch);
    expect(mockClose).toHaveBeenCalled();
    expect(mockLoadLendings.mock.calls.length).toBeGreaterThan(1);
  });

  it('Delete confirms with borrower and amount, deletes every record for that borrower and goes back', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((() => {}) as any);
    mockLoadLendings.mockResolvedValue(RECORDS);
    const root = await renderAsync(<LendingHistory name="Rohan Mehta" />);

    act(() => {
      findButton(root, copy.lending.delete).props.onPress();
    });

    expect(alertSpy).toHaveBeenCalledTimes(1);
    const [title, message, buttons] = alertSpy.mock.calls[0] as any[];
    expect(title).toBe(
      copy.lending.deleteConfirm('Rohan Mehta', formatMoney(300000)),
    );
    expect(message).toBeUndefined();
    expect(mockDeleteLending).not.toHaveBeenCalled();

    const deleteButton = buttons.find((b: any) => b.text === copy.lending.delete);
    expect(deleteButton).toBeTruthy();
    await act(async () => {
      await deleteButton.onPress();
    });

    expect(mockDeleteLending).toHaveBeenCalledWith('r1');
    expect(mockDeleteLending).toHaveBeenCalledWith('r2');
    expect(mockDeleteLending).toHaveBeenCalledWith('r3');
    expect(mockBack).toHaveBeenCalled();
  });

  it('uses app theme tokens only, with no raw hex colours in the new lending UI or form files', () => {
    const files = [
      'src/features/lending/LendingDetails.tsx',
      'src/features/lending/LendingHistory.tsx',
      'src/features/lending/RecordRepaymentDialog.tsx',
      'src/features/lending/RecordRepaymentScreen.tsx',
      'app/lending/history/[name].tsx',
      'app/lending/repayment.tsx',
      'app/lending/repayment/amount.tsx',
      'src/features/payment/AmountStep.tsx',
      'src/features/payment/DetailsStep.tsx',
      'src/data/lending.ts',
    ];
    for (const file of files) {
      const src = fs.readFileSync(path.join(process.cwd(), file), 'utf8');
      expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    }
  });
});
