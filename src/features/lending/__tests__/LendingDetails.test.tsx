import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../../ui/useTheme';
import { LendingDetails, RepayLendingDialog, EditLendingDialog } from '../LendingDetails';
import LendingScreen from '../../../../app/lending';
import { copy } from '../../../ui/copy';
import { formatMoney } from '../../../ui/Money';
import type { LendingRecord } from '../../../data/lending';

const mockLoadLendings = jest.fn();
const mockRecordRepayment = jest.fn();
const mockUpdateLending = jest.fn();
const mockDeleteLending = jest.fn();
const mockOpen = jest.fn();
const mockClose = jest.fn();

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
  router: { push: jest.fn() },
  useFocusEffect: (cb: any) => {
    if (typeof cb === 'function') cb();
  },
}));

jest.mock('../../../data/payments', () => ({
  usePayments: () => ({ payments: [] }),
}));

jest.mock('../../../data/settings', () => ({
  getTheme: jest.fn().mockResolvedValue(null),
  setTheme: jest.fn().mockResolvedValue(undefined),
}));

function makeRecord(overrides: Partial<LendingRecord> = {}): LendingRecord {
  return {
    id: 'l1',
    borrowerName: 'Asha',
    amountPaise: 10000,
    repaidPaise: 0,
    note: null,
    createdAt: 1,
    updatedAt: 1,
    lentAt: 1,
    ...overrides,
  };
}

const RECORDS: LendingRecord[] = [
  makeRecord({ repaidPaise: 5000 }),
  makeRecord({ id: 'l2', borrowerName: 'Ravi', amountPaise: 20000, repaidPaise: 0 }),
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

function countRows(root: any): number {
  return root.root.findAll(
    (node: any) =>
      typeof node.type === 'string' &&
      typeof node.props?.testID === 'string' &&
      node.props.testID.startsWith('lending-row-'),
    { deep: true },
  ).length;
}

function fillWidth(root: any, index: number): string | undefined {
  const fill = root.root.findAll(
    (node: any) =>
      typeof node.type === 'string' &&
      node.props?.testID === `lending-progress-${index}`,
    { deep: true },
  )[0];
  return fill?.props?.style?.width;
}

function countLoanRows(root: any): number {
  return root.root.findAll(
    (node: any) =>
      typeof node.type === 'string' &&
      typeof node.props?.testID === 'string' &&
      node.props.testID.startsWith('lending-loan-'),
    { deep: true },
  ).length;
}

function findHeader(root: any, index = 0) {
  return root.root.findAll(
    (node: any) => node.props?.testID === `lending-row-${index}`,
    { deep: true },
  )[0];
}

function findAllButtons(root: any, accessibilityLabel: string): any[] {
  return root.root.findAll(
    (node: any) =>
      typeof node.props?.onPress === 'function' &&
      node.props?.accessibilityRole === 'button' &&
      node.props?.accessibilityLabel === accessibilityLabel,
    { deep: true },
  );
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

describe('LendingDetails', () => {
  it('shows the total, one row per borrower and a progress bar per row', async () => {
    const root = await renderAsync(<LendingDetails />);
    const json = JSON.stringify(root.toJSON());

    expect(json).toContain(copy.lending.title);
    expect(json).toContain(`${copy.lending.total} ₹250`);
    expect(countRows(root)).toBe(2);

    // Asha: returned 5000 / lent 10000 = 50%. Ravi: 0%.
    expect(fillWidth(root, 0)).toBe('50%');
    expect(fillWidth(root, 1)).toBe('0%');

    expect(json).toContain(`${copy.lending.pending} ₹50`);
    expect(json).toContain(`${copy.lending.returned} ₹50`);
    expect(json).toContain(`${copy.lending.pending} ₹200`);
    expect(json).toContain(`${copy.lending.returned} ₹0`);
  });

  it('groups the same borrower across case and whitespace into one summed row', async () => {
    mockLoadLendings.mockResolvedValue([
      makeRecord({
        id: 'a',
        borrowerName: 'Test Borrower',
        amountPaise: 10000,
        repaidPaise: 5000,
      }),
      makeRecord({
        id: 'b',
        borrowerName: ' test borrower ',
        amountPaise: 20000,
        repaidPaise: 10000,
      }),
      makeRecord({
        id: 'c',
        borrowerName: 'Ravi',
        amountPaise: 5000,
        repaidPaise: 0,
      }),
    ]);

    const root = await renderAsync(<LendingDetails />);
    const json = JSON.stringify(root.toJSON());

    // Test Borrower merged: 30000 lent, 15000 returned -> ₹150 pending at 50%.
    // Ravi stays separate: ₹50 pending at 0%.
    expect(countRows(root)).toBe(2);
    expect(json).toContain('Test Borrower');
    expect(json).not.toContain(' test borrower ');
    expect(json).toContain(`${copy.lending.pending} ₹150`);
    expect(json).toContain(`${copy.lending.returned} ₹150`);
    expect(json).toContain(`${copy.lending.pending} ₹50`);
    expect(fillWidth(root, 0)).toBe('50%');
    expect(fillWidth(root, 1)).toBe('0%');

    // Overall outstanding is unchanged: 15000 + 5000 = 20000 paise.
    expect(json).toContain(`${copy.lending.total} ₹200`);
  });

  it('shows the total in a folder card with a mono amount and the active count', async () => {
    const { FolderCard } = require('../../../ui/FolderCard');
    const root = await renderAsync(<LendingDetails />);

    const folder = root.root.findAll((node: any) => node.type === FolderCard, { deep: true });
    expect(folder.length).toBeGreaterThan(0);
    const json = JSON.stringify(root.toJSON());
    expect(json).toContain(`${copy.lending.total} ₹250`);
    expect(json).toContain('2 active');
  });

  it('counts only borrowers with a pending amount in the active count', async () => {
    mockLoadLendings.mockResolvedValue([
      makeRecord({ repaidPaise: 10000 }),
      makeRecord({ id: 'l2', borrowerName: 'Ravi', amountPaise: 20000, repaidPaise: 0 }),
    ]);
    const root = await renderAsync(<LendingDetails />);
    const json = JSON.stringify(root.toJSON());

    expect(json).toContain('1 active');
    expect(json).not.toContain('2 active');
  });

  it('renders the empty state inside a folder card', async () => {
    const { FolderCard } = require('../../../ui/FolderCard');
    mockLoadLendings.mockResolvedValue([]);
    const root = await renderAsync(<LendingDetails />);

    const folder = root.root.findAll((node: any) => node.type === FolderCard, { deep: true });
    expect(folder.length).toBeGreaterThanOrEqual(2);
    expect(JSON.stringify(root.toJSON())).toContain(copy.lending.empty);
  });

  it('shows the empty state and ₹0 when there are no records', async () => {
    mockLoadLendings.mockResolvedValue([]);
    const root = await renderAsync(<LendingDetails />);
    const json = JSON.stringify(root.toJSON());

    expect(json).toContain(copy.lending.title);
    expect(json).toContain(`${copy.lending.total} ₹0`);
    expect(json).toContain(copy.lending.empty);
    expect(countRows(root)).toBe(0);
  });

  it('expands a grouped row to show each loan with its own date', async () => {
    const first = new Date(2026, 0, 5).getTime();
    const second = new Date(2026, 2, 9).getTime();
    mockLoadLendings.mockResolvedValue([
      makeRecord({ id: 'a', borrowerName: 'Asha', amountPaise: 10000, lentAt: first }),
      makeRecord({ id: 'b', borrowerName: 'asha', amountPaise: 20000, lentAt: second }),
    ]);

    const root = await renderAsync(<LendingDetails />);
    expect(countLoanRows(root)).toBe(0);
    expect(findHeader(root, 0).props.accessibilityState).toEqual({ expanded: false });

    act(() => {
      findHeader(root, 0).props.onPress();
    });

    expect(countLoanRows(root)).toBe(2);
    expect(findHeader(root, 0).props.accessibilityState).toEqual({ expanded: true });
    const json = JSON.stringify(root.toJSON());
    const fmt = (ms: number) =>
      new Date(ms).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    expect(json).toContain(fmt(first));
    expect(json).toContain(fmt(second));
    // The header still shows the summed pending amount.
    expect(json).toContain(`${copy.lending.pending} ₹300`);

    act(() => {
      findHeader(root, 0).props.onPress();
    });

    expect(countLoanRows(root)).toBe(0);
    expect(findHeader(root, 0).props.accessibilityState).toEqual({ expanded: false });
  });

  it('Repay on the second loan records against that loan and refreshes totals', async () => {
    mockLoadLendings.mockResolvedValue([
      makeRecord({ id: 'a', borrowerName: 'Asha', amountPaise: 10000 }),
      makeRecord({ id: 'b', borrowerName: 'Asha', amountPaise: 20000 }),
    ]);
    mockRecordRepayment.mockResolvedValue(
      makeRecord({ id: 'b', borrowerName: 'Asha', amountPaise: 20000, repaidPaise: 15000 }),
    );

    const root = await renderAsync(<LendingDetails />);
    act(() => {
      findHeader(root, 0).props.onPress();
    });

    const repayButtons = findAllButtons(root, `${copy.lending.repay} Asha`);
    expect(repayButtons).toHaveLength(2);

    act(() => {
      repayButtons[1].props.onPress();
    });

    expect(mockOpen).toHaveBeenCalledTimes(1);
    const dialog = mockOpen.mock.calls[0][0].children;
    expect(dialog.props.record.id).toBe('b');

    mockLoadLendings.mockResolvedValue([
      makeRecord({ id: 'a', borrowerName: 'Asha', amountPaise: 10000 }),
      makeRecord({ id: 'b', borrowerName: 'Asha', amountPaise: 20000, repaidPaise: 15000 }),
    ]);
    await act(async () => {
      await dialog.props.onRepaid(15000);
    });

    expect(mockRecordRepayment).toHaveBeenCalledWith('b', 15000);
    expect(mockClose).toHaveBeenCalled();
    expect(mockLoadLendings.mock.calls.length).toBeGreaterThan(1);
    const json = JSON.stringify(root.toJSON());
    // Pending dropped from ₹300 to ₹150; group progress is 15000/30000 = 50%.
    expect(json).toContain(`${copy.lending.pending} ₹150`);
    expect(fillWidth(root, 0)).toBe('50%');
  });

  it('the repay dialog rejects an amount above the pending amount', async () => {
    const record = makeRecord({ amountPaise: 10000, repaidPaise: 4000 });
    const onRepaid = jest.fn();

    const root = await renderAsync(
      <RepayLendingDialog
        record={record}
        onCancel={jest.fn()}
        onRepaid={onRepaid}
      />,
    );

    const amount = root.root.findAll(
      (node: any) =>
        node.props?.accessibilityLabel === copy.amount &&
        typeof node.props?.onChangeText === 'function',
      { deep: true },
    )[0];
    act(() => {
      amount.props.onChangeText('60.01');
    });
    act(() => {
      findAllButtons(root, copy.save)[0].props.onPress();
    });

    expect(onRepaid).not.toHaveBeenCalled();
    expect(JSON.stringify(root.toJSON())).toContain(copy.lending.repayInvalid);
  });

  it('the edit dialog warns before saving and passes the new date', async () => {
    const record = makeRecord({
      id: 'a',
      amountPaise: 10000,
      lentAt: new Date(2026, 0, 5).getTime(),
    });
    const onSaved = jest.fn();
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((() => {}) as any);

    const root = await renderAsync(
      <EditLendingDialog record={record} onCancel={jest.fn()} onSaved={onSaved} />,
    );

    const dateButton = root.root.findAll(
      (node: any) =>
        typeof node.props?.onPress === 'function' &&
        typeof node.props?.accessibilityLabel === 'string' &&
        node.props.accessibilityLabel.startsWith(copy.lending.lentOn),
      { deep: true },
    )[0];
    act(() => {
      dateButton.props.onPress();
    });
    const picker = root.root.findAll(
      (node: any) => node.type === 'DateTimePicker',
      { deep: true },
    )[0];
    const picked = new Date(2026, 5, 15);
    act(() => {
      picker.props.onChange({ type: 'set' }, picked);
    });

    act(() => {
      findAllButtons(root, copy.saveChanges)[0].props.onPress();
    });

    expect(alertSpy).toHaveBeenCalledTimes(1);
    expect(alertSpy.mock.calls[0][0]).toBe(copy.lending.editWarning);
    expect(onSaved).not.toHaveBeenCalled();

    const confirm = (alertSpy.mock.calls[0][2] as any[]).find(
      (button) => button.text === copy.lending.editConfirm,
    );
    expect(confirm).toBeTruthy();
    await act(async () => {
      await confirm.onPress();
    });

    expect(onSaved).toHaveBeenCalledWith({
      borrowerName: 'Asha',
      amountPaise: 10000,
      lentAt: picked.getTime(),
      note: null,
    });
  });

  it('Edit on a loan saves through updateLending and reloads', async () => {
    mockLoadLendings.mockResolvedValue([
      makeRecord({ id: 'a', borrowerName: 'Asha', amountPaise: 10000 }),
    ]);

    const root = await renderAsync(<LendingDetails />);
    act(() => {
      findHeader(root, 0).props.onPress();
    });

    act(() => {
      findAllButtons(root, `${copy.lending.edit} Asha`)[0].props.onPress();
    });

    const dialog = mockOpen.mock.calls[0][0].children;
    expect(dialog.props.record.id).toBe('a');

    const patch = { borrowerName: 'Asha', amountPaise: 12000, lentAt: 5000, note: 'x' };
    await act(async () => {
      await dialog.props.onSaved(patch);
    });

    expect(mockUpdateLending).toHaveBeenCalledWith('a', patch);
    expect(mockClose).toHaveBeenCalled();
    expect(mockLoadLendings.mock.calls.length).toBeGreaterThan(1);
  });

  it('Delete confirms with the borrower and amount, deletes that loan and collapses', async () => {
    mockLoadLendings.mockResolvedValue([
      makeRecord({ id: 'a', borrowerName: 'Asha', amountPaise: 10000 }),
      makeRecord({ id: 'b', borrowerName: 'Ravi', amountPaise: 5000 }),
    ]);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((() => {}) as any);

    const root = await renderAsync(<LendingDetails />);
    act(() => {
      findHeader(root, 0).props.onPress();
    });
    expect(countLoanRows(root)).toBe(1);

    act(() => {
      findAllButtons(root, `${copy.lending.delete} Asha`)[0].props.onPress();
    });

    expect(alertSpy).toHaveBeenCalledTimes(1);
    const [title, message, buttons] = alertSpy.mock.calls[0] as any[];
    expect(title).toBe(copy.lending.deleteConfirm('Asha', formatMoney(10000)));
    expect(title).toContain('₹100');
    expect(message).toBeUndefined();
    expect(mockDeleteLending).not.toHaveBeenCalled();

    mockLoadLendings.mockResolvedValue([
      makeRecord({ id: 'b', borrowerName: 'Ravi', amountPaise: 5000 }),
    ]);
    const deleteButton = buttons.find((button: any) => button.text === copy.lending.delete);
    await act(async () => {
      await deleteButton.onPress();
    });

    expect(mockDeleteLending).toHaveBeenCalledWith('a');
    // Only that loan is gone; the empty group collapses.
    expect(countLoanRows(root)).toBe(0);
    expect(countRows(root)).toBe(1);
    expect(JSON.stringify(root.toJSON())).toContain(`${copy.lending.total} ₹50`);
  });
});

describe('lending route', () => {
  it('renders the full expandable lending details', async () => {
    const root = await renderAsync(<LendingScreen />);
    const json = JSON.stringify(root.toJSON());

    expect(json).toContain(copy.lending.title);
    expect(json).toContain(`${copy.lending.total} ₹250`);
    expect(countRows(root)).toBe(2);

    act(() => {
      findHeader(root, 0).props.onPress();
    });

    expect(countLoanRows(root)).toBe(1);
  });
});
