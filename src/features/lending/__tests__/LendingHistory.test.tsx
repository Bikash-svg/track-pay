import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { Alert, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as fs from 'fs';
import * as path from 'path';
import { ThemeProvider } from '../../../ui/useTheme';
import { LendingHistory } from '../LendingHistory';
import { copy } from '../../../ui/copy';
import { formatMoney } from '../../../ui/Money';
import type { LendingRecord } from '../../../data/lending';

const mockLoadLendings = jest.fn();
const mockRecordRepayment = jest.fn();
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

  it('Record repayment opens RepayLendingDialog for a single pending record and reloads after saving', async () => {
    mockLoadLendings.mockResolvedValue([
      makeRecord({ id: 'single', repaidPaise: 0, repayments: [] }),
    ]);
    const root = await renderAsync(<LendingHistory name="Rohan Mehta" />);

    act(() => {
      findButton(root, copy.lending.recordRepayment).props.onPress();
    });
    expect(mockOpen).toHaveBeenCalledTimes(1);
    const dialog = mockOpen.mock.calls[0][0].children;
    expect(dialog.props.record.id).toBe('single');

    await act(async () => {
      await dialog.props.onRepaid(500);
    });
    expect(mockRecordRepayment).toHaveBeenCalledWith('single', 500);
    expect(mockClose).toHaveBeenCalled();
    expect(mockLoadLendings.mock.calls.length).toBeGreaterThan(1);
  });

  it('Record repayment lets the user pick a pending record when several exist', async () => {
    const root = await renderAsync(<LendingHistory name="Rohan Mehta" />);
    act(() => {
      findButton(root, copy.lending.recordRepayment).props.onPress();
    });
    expect(mockOpen).toHaveBeenCalledTimes(1);
    const picker = mockOpen.mock.calls[0][0].children;
    const pickerRoot = await renderAsync(picker);
    const options = pickerRoot.root.findAll(
      (node: any) =>
        typeof node.props?.onPress === 'function' &&
        node.props?.accessibilityRole === 'button' &&
        typeof node.props?.accessibilityLabel === 'string' &&
        node.props.accessibilityLabel.includes(formatMoney(100000)),
      { deep: true },
    );
    expect(options.length).toBeGreaterThan(0);
    act(() => {
      options[0].props.onPress();
    });
    expect(mockOpen).toHaveBeenCalledTimes(2);
    const dialog = mockOpen.mock.calls[1][0].children;
    expect(dialog.props.record.id).toBe('r2');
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
      'app/lending/history/[name].tsx',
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
