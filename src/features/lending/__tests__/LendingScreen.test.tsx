import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../../ui/useTheme';
import { dark, light } from '../../../ui/theme';
import LendingScreen from '../../../../app/lending';
import { copy } from '../../../ui/copy';
import type { LendingRecord } from '../../../data/lending';

const mockLoadLendings = jest.fn();
const mockGetTheme = jest.fn();
const mockPush = jest.fn();

jest.mock('../../../data/lending', () => ({
  loadLendings: () => mockLoadLendings(),
  recordRepayment: jest.fn(),
  updateLending: jest.fn(),
  deleteLending: jest.fn(),
}));

jest.mock('../../../ui/DialogProvider', () => ({
  useDialog: () => ({ open: jest.fn(), close: jest.fn(), visible: false }),
}));

jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  const MockDateTimePicker = (props: any) =>
    React.createElement('DateTimePicker', props);
  return { __esModule: true, default: MockDateTimePicker };
});

jest.mock('expo-router', () => ({
  router: {
    push: (...args: any[]) => mockPush(...args),
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: () => true,
  },
  useFocusEffect: (cb: any) => {
    if (typeof cb === 'function') cb();
  },
}));

jest.mock('../../../data/payments', () => ({
  usePayments: () => ({ payments: [] }),
}));

jest.mock('../../../data/settings', () => ({
  getTheme: () => mockGetTheme(),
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
    repayments: [],
    ...overrides,
  };
}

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

function findScreenRoot(root: any) {
  return root.root.findAll(
    (node: any) =>
      typeof node.type === 'string' &&
      Array.isArray(node.props?.style) &&
      node.props.style.some(
        (part: any) => part && typeof part.paddingTop === 'number',
      ) &&
      node.props.style.some(
        (part: any) => part && typeof part.backgroundColor === 'string',
      ),
    { deep: true },
  )[0];
}

function findRootPart(screen: any) {
  return screen.props.style.find(
    (part: any) => part && typeof part.paddingTop === 'number',
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockLoadLendings.mockResolvedValue([makeRecord()]);
  mockGetTheme.mockResolvedValue(null);
});

describe('Lending route safe area and background', () => {
  it('pads below the status bar and uses the light canvas by default', async () => {
    const root = await renderAsync(<LendingScreen />);
    const screen = findScreenRoot(root);

    expect(screen).toBeTruthy();
    expect(findRootPart(screen)).toMatchObject({
      paddingTop: 24,
      backgroundColor: light.canvas,
    });
    expect(findRootPart(screen).backgroundColor).not.toBe('#ffffff');

    // Content still renders inside the themed screen.
    const json = JSON.stringify(root.toJSON());
    expect(json).toContain(copy.lending.title);
    expect(json).toContain('₹100');
  });

  it('uses the light canvas when the light theme is active', async () => {
    mockGetTheme.mockResolvedValue('light');
    const root = await renderAsync(<LendingScreen />);
    const screen = findScreenRoot(root);

    expect(screen).toBeTruthy();
    expect(findRootPart(screen)).toMatchObject({
      paddingTop: 24,
      backgroundColor: light.canvas,
    });
    expect(findRootPart(screen).backgroundColor).not.toBe('#ffffff');

    const json = JSON.stringify(root.toJSON());
    expect(json).toContain(copy.lending.title);
    expect(json).toContain('₹100');
  });

  it('shows the Add lending + button in the total due card with a 44 px target', async () => {
    const root = await renderAsync(<LendingScreen />);
    const add = root.root.findAll(
      (node: any) =>
        node.props?.testID === 'lending-add' &&
        typeof node.props?.onPress === 'function',
      { deep: true },
    )[0];
    expect(add).toBeTruthy();
    expect(add.props.accessibilityRole).toBe('button');
    expect(add.props.accessibilityLabel).toBe(copy.lending.add);
    expect(StyleSheet.flatten(add.props.style).minHeight).toBeGreaterThanOrEqual(44);

    act(() => {
      add.props.onPress();
    });
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/add-payment',
      params: { lending: '1' },
    });
  });
});
