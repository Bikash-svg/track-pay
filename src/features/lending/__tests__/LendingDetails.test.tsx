import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { Alert, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../../ui/useTheme';
import {
  LendingDetails,
  RepayLendingDialog,
  EditLendingDialog,
} from '../LendingDetails';
import { copy } from '../../../ui/copy';
import { formatMoney } from '../../../ui/Money';
import type { LendingRecord } from '../../../data/lending';

const mockLoadLendings = jest.fn();
const mockOpen = jest.fn();
const mockClose = jest.fn();
const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockRouterState = { canGoBack: true };

jest.mock('../../../data/lending', () => ({
  loadLendings: () => mockLoadLendings(),
  recordRepayment: jest.fn(),
  updateLending: jest.fn(),
  deleteLending: jest.fn(),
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
    canGoBack: () => mockRouterState.canGoBack,
  },
  useFocusEffect: (cb: any) => {
    if (typeof cb === 'function') cb();
  },
}));

function makeRecord(overrides: Partial<LendingRecord> = {}): LendingRecord {
  return {
    id: 'l1',
    borrowerName: 'Asha Rao',
    amountPaise: 10000,
    repaidPaise: 5000,
    note: null,
    createdAt: 1,
    updatedAt: 1,
    lentAt: 1,
    repayments: [],
    ...overrides,
  };
}

const RECORDS: LendingRecord[] = [
  makeRecord({ id: 'l1', borrowerName: 'Asha', amountPaise: 10000, repaidPaise: 5000 }),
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

function textOf(node: any): string {
  const parts: string[] = [];
  const walk = (value: any) => {
    if (value == null || typeof value === 'boolean') return;
    if (typeof value === 'string' || typeof value === 'number') {
      parts.push(String(value));
      return;
    }
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    if (value.props) walk(value.props.children);
  };
  walk(node.props?.children);
  return parts.join('');
}

function findByLabel(root: any, label: string) {
  return root.root.findAll(
    (node: any) =>
      typeof node.props?.onPress === 'function' &&
      node.props?.accessibilityRole === 'button' &&
      node.props?.accessibilityLabel === label,
    { deep: true },
  );
}

function findAddButton(root: any) {
  return root.root.findAll(
    (node: any) =>
      node.props?.testID === 'lending-add' &&
      typeof node.props?.onPress === 'function',
    { deep: true },
  )[0];
}

function findBackButton(root: any) {
  return findByLabel(root, copy.pending.back)[0];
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

function findRow(root: any, index = 0) {
  return root.root.findAll(
    (node: any) =>
      node.props?.testID === `lending-row-${index}` &&
      typeof node.props?.onPress === 'function',
    { deep: true },
  )[0];
}

function fillWidth(root: any, index: number): string | undefined {
  const fill = root.root.findAll(
    (node: any) => node.props?.testID === `lending-progress-${index}`,
    { deep: true },
  )[0];
  return StyleSheet.flatten(fill?.props?.style)?.width;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockRouterState.canGoBack = true;
  mockLoadLendings.mockResolvedValue(RECORDS);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('LendingDetails', () => {
  it('header shows back, centered title, active pill and + add button', async () => {
    const root = await renderAsync(<LendingDetails />);
    const json = JSON.stringify(root.toJSON());

    expect(json).toContain(copy.lending.title);
    expect(json).toContain('2 active');
    expect(json).toContain(copy.lending.total);
    expect(json).toContain(formatMoney(25000));

    const back = findBackButton(root);
    expect(back).toBeTruthy();
    expect(StyleSheet.flatten(back.props.style).minHeight).toBeGreaterThanOrEqual(44);

    act(() => {
      back.props.onPress();
    });
    expect(mockBack).toHaveBeenCalled();

    const add = findAddButton(root);
    expect(add).toBeTruthy();
    expect(add.props.accessibilityRole).toBe('button');
    expect(add.props.accessibilityLabel).toBe(copy.lending.add);
    expect(StyleSheet.flatten(add.props.style).minHeight).toBeGreaterThanOrEqual(44);
  });

  it('back falls back to home when there is no navigation history', async () => {
    mockRouterState.canGoBack = false;
    const root = await renderAsync(<LendingDetails />);
    act(() => {
      findBackButton(root).props.onPress();
    });
    expect(mockReplace).toHaveBeenCalledWith('/');
  });

  it('the + button routes to /add-payment with the lending preset', async () => {
    const root = await renderAsync(<LendingDetails />);
    act(() => {
      findAddButton(root).props.onPress();
    });
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/add-payment',
      params: { lending: '1' },
    });
    expect(mockOpen).not.toHaveBeenCalled();
  });

  it('borrower cards show initials, pending · returned, progress and chevron; whole card opens history', async () => {
    const root = await renderAsync(<LendingDetails />);
    const json = JSON.stringify(root.toJSON());

    expect(countRows(root)).toBe(2);
    expect(json).toContain('AS');
    expect(json).toContain('Asha');
    expect(json).toContain(`${copy.lending.pending} ₹50 · ${copy.lending.returned} ₹50`);
    expect(json).toContain(`${copy.lending.pending} ₹200 · ${copy.lending.returned} ₹0`);
    expect(fillWidth(root, 0)).toBe('50%');
    expect(fillWidth(root, 1)).toBe('0%');
    expect(json).not.toContain(copy.lending.repay);
    expect(json).not.toContain(copy.lending.edit);
    expect(json).not.toContain(copy.lending.delete);

    act(() => {
      findRow(root, 0).props.onPress();
    });
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/lending/history/[name]',
      params: { name: 'Asha' },
    });

    act(() => {
      findRow(root, 1).props.onPress();
    });
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/lending/history/[name]',
      params: { name: 'Ravi' },
    });
  });

  it('groups the same borrower across case and whitespace into one card', async () => {
    mockLoadLendings.mockResolvedValue([
      makeRecord({
        id: 'a',
        borrowerName: 'Rohan Mehta',
        amountPaise: 10000,
        repaidPaise: 5000,
      }),
      makeRecord({
        id: 'b',
        borrowerName: ' rohan mehta ',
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

    expect(countRows(root)).toBe(2);
    expect(json).toContain('Rohan Mehta');
    expect(json).toContain('RM');
    expect(json).not.toContain(' rohan mehta ');
    expect(json).toContain(`${copy.lending.pending} ₹150 · ${copy.lending.returned} ₹150`);
    expect(json).toContain(`${copy.lending.pending} ₹50 · ${copy.lending.returned} ₹0`);
    expect(fillWidth(root, 0)).toBe('50%');
    expect(json).toContain(`${copy.lending.total}`);
    expect(json).toContain(formatMoney(20000));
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
    expect(folder.length).toBeGreaterThanOrEqual(1);
    expect(JSON.stringify(root.toJSON())).toContain(copy.lending.empty);
    expect(JSON.stringify(root.toJSON())).toContain('0 active');
    expect(JSON.stringify(root.toJSON())).toContain(formatMoney(0));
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
      findByLabel(root, copy.save)[0].props.onPress();
    });

    expect(onRepaid).not.toHaveBeenCalled();
    expect(JSON.stringify(root.toJSON())).toContain(copy.lending.repayInvalid);
  });

  it('the edit dialog keeps Edit title, Save changes and warns before saving with the new date', async () => {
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

    expect(JSON.stringify(root.toJSON())).toContain(copy.lending.edit);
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
      findByLabel(root, copy.saveChanges)[0].props.onPress();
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
      borrowerName: 'Asha Rao',
      amountPaise: 10000,
      lentAt: picked.getTime(),
      note: null,
    });
  });
});
