// Step 9.2 — screen-level accessibility audit (verification only).
//
// Reuses the existing screen mocks/wrappers and checks, for Home, History,
// PendingGrid, LendingDetails and Settings:
//   - every rendered Pressable control has a usable label (explicit
//     accessibilityLabel, or visible text)
//   - primary controls meet the 44 px minimum target
//   - status is shown as text wherever a status tag renders
//
// No product code is changed by this step. Findings that need a fix are
// reported to the owner, not patched here. 130% font scale, screen-reader
// announcements and reduce-motion belong to the owner's device check.

import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { StyleSheet, Switch } from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../ui/useTheme';
import { TopBar } from '../../ui/TopBar';
import {
  PaymentsProvider,
  setPaymentsSeed,
  type Payment,
} from '../../data/payments';
import { DialogProvider } from '../../ui/DialogProvider';
import { PendingCountProvider } from '../../ui/PendingCountProvider';
import { setStorage } from '../../data/settings';
import { copy } from '../../ui/copy';
import HomeScreen from '../../../app/(tabs)/index';
import HistoryScreen from '../../../app/(tabs)/history';
import { PendingGrid } from '../pending/PendingGrid';
import { LendingDetails } from '../lending/LendingDetails';
import SettingsScreen from '../../../app/(tabs)/settings';

const mockLoadAll = jest.fn();
const mockLoadLendings = jest.fn();

jest.mock('../../data/pendingItems', () => ({
  loadAll: () => mockLoadAll(),
  removeOne: jest.fn(),
}));

jest.mock('../pending/scanEngine', () => ({
  startBatch: jest.fn(),
  scanIds: jest.fn(),
}));

jest.mock('../../data/lending', () => ({
  loadLendings: () => mockLoadLendings(),
  recordRepayment: jest.fn(),
  updateLending: jest.fn(),
  deleteLending: jest.fn(),
}));

// PendingPod pulls in native scan/notification modules; same stub as the
// existing Home tests.
jest.mock('../pending/PendingPod', () => ({
  PendingPod: () => null,
}));

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    router: {
      push: jest.fn(),
      back: jest.fn(),
      replace: jest.fn(),
      canGoBack: () => true,
    },
    useFocusEffect: (cb: any) => {
      React.useEffect(() => cb(), [cb]);
    },
  };
});

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///data/user/0/com.bkas.trackpay/cache/',
  writeAsStringAsync: jest.fn().mockResolvedValue(undefined),
  readAsStringAsync: jest.fn().mockResolvedValue(''),
}));

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn().mockResolvedValue({ canceled: true, assets: [] }),
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn().mockResolvedValue(true),
  shareAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('expo-print', () => ({
  printToFileAsync: jest.fn().mockResolvedValue({ uri: 'file:///statement.pdf' }),
}));

jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  const MockDateTimePicker = (props: any) =>
    React.createElement('DateTimePicker', props);
  return { __esModule: true, default: MockDateTimePicker };
});

function makePayment(overrides: Partial<Payment> = {}): Payment {
  const now = new Date();
  return {
    id: 'p1',
    amountPaise: 10000,
    payeeName: 'Cafe Mocha',
    payeeVpa: null,
    label: null,
    category: 'Food',
    status: 'success',
    source: 'manual',
    reviewed: true,
    createdAt: new Date(now.getFullYear(), now.getMonth(), 1, 10, 0).getTime(),
    paidAt: null,
    upiRef: null,
    ...overrides,
  };
}

const NOW = Date.now();

const PENDING_ITEMS = [
  {
    id: '1',
    imagePath: 'file:///1.jpg',
    originalName: null,
    capturedAt: NOW,
    status: 'scanned',
    scanResult: null,
    error: null,
    paymentId: null,
  },
  {
    id: '2',
    imagePath: 'file:///2.jpg',
    originalName: null,
    capturedAt: NOW,
    status: 'unscanned',
    scanResult: null,
    error: null,
    paymentId: null,
  },
];

const LENDINGS = [
  {
    id: 'l1',
    borrowerName: 'Asha',
    amountPaise: 50000,
    repaidPaise: 20000,
    lentAt: NOW,
    note: null,
    createdAt: NOW,
    updatedAt: NOW,
  },
];

async function renderScreen(node: React.ReactNode) {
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
              <DialogProvider>
                <PendingCountProvider>{node}</PendingCountProvider>
              </DialogProvider>
            </PaymentsProvider>
          </ThemeProvider>
        </SafeAreaProvider>
      </NavigationContext.Provider>,
    );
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

// Plain-text children of a node, without stringifying ReactTestInstance (which
// carries circular context references).
function textContent(node: any): string {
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
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

function controls(root: any) {
  // The rendered Pressable only. Custom wrappers such as Button and PayRow also
  // carry an onPress prop but forward their label to the Pressable they render.
  return root.root.findAll(
    (node: any) => {
      const type = node.type;
      const name =
        typeof type === 'string' ? type : type?.displayName ?? type?.name;
      return name === 'Pressable' && typeof node.props?.onPress === 'function';
    },
    { deep: true },
  );
}

// A control passes when it has an explicit label or readable text.
function labelOf(node: any): string {
  const explicit =
    typeof node.props?.accessibilityLabel === 'string'
      ? node.props.accessibilityLabel.trim()
      : '';
  return explicit || textContent(node);
}

function styleOf(node: any): { minHeight?: number; aspectRatio?: number; width?: any } {
  return (StyleSheet.flatten(node.props?.style) ?? {}) as any;
}

function findByLabel(root: any, label: string): any {
  return controls(root).find(
    (node: any) => node.props?.accessibilityLabel === label,
  );
}

function switches(root: any) {
  return root.root.findAll(
    (node: any) =>
      node.type === Switch && typeof node.props?.onValueChange === 'function',
    { deep: true },
  );
}

function findByTestID(root: any, testID: string): any {
  return root.root.findAll(
    (node: any) =>
      typeof node.props?.testID === 'string' && node.props.testID === testID,
    { deep: true },
  )[0];
}

function expectEveryControlLabelled(root: any) {
  const found = controls(root);
  expect(found.length).toBeGreaterThan(0);
  const unlabelled = found.filter((node: any) => labelOf(node) === '');
  expect(
    unlabelled.map((node: any) => ({
      role: node.props?.accessibilityRole,
      testID: node.props?.testID,
    })),
  ).toEqual([]);
}

beforeEach(() => {
  jest.clearAllMocks();
  setPaymentsSeed([makePayment()]);
  mockLoadAll.mockResolvedValue(PENDING_ITEMS);
  mockLoadLendings.mockResolvedValue(LENDINGS);
  setStorage({
    getItem: jest.fn().mockResolvedValue(null),
    setItem: jest.fn().mockResolvedValue(undefined),
    removeItem: jest.fn().mockResolvedValue(undefined),
  });
});

describe('9.2 screen-level accessibility', () => {
  it('Home: every control is labelled, rows meet 44 px, Done is text', async () => {
    const root = await renderScreen(<HomeScreen />);

    expectEveryControlLabelled(root);

    const payRow = findByLabel(root, 'Cafe Mocha, Food');
    expect(payRow).toBeDefined();
    expect(styleOf(payRow).minHeight).toBeGreaterThanOrEqual(44);

    const lendingHeader = root.root.findAll(
      (node: any) =>
        typeof node.props?.onPress === 'function' &&
        typeof node.props?.accessibilityLabel === 'string' &&
        node.props.accessibilityLabel.startsWith(copy.lending.title),
      { deep: true },
    )[0];
    expect(lendingHeader).toBeDefined();
    expect(styleOf(lendingHeader).minHeight).toBeGreaterThanOrEqual(44);

    expect(allText(root)).toContain('Done');
  });

  it('History: every control is labelled, month header meets 44 px, Done and Lended are text', async () => {
    const root = await renderScreen(<HistoryScreen />);

    expectEveryControlLabelled(root);

    const header = findByTestID(root, 'month-group-header');
    expect(header).toBeDefined();
    expect(styleOf(header).minHeight).toBeGreaterThanOrEqual(44);

    const text = allText(root);
    expect(text).toContain('Done');
    expect(text).toContain('Lended');
    expect(findByLabel(root, 'Cafe Mocha')).toBeDefined();
    expect(findByLabel(root, 'Asha')).toBeDefined();
  });

  it('PendingGrid: every control is labelled and status chips are text', async () => {
    const root = await renderScreen(<PendingGrid />);

    expectEveryControlLabelled(root);

    const thumbnails = root.root.findAll(
      (node: any) =>
        typeof node.props?.onLongPress === 'function' &&
        typeof node.props?.accessibilityLabel === 'string' &&
        node.props.accessibilityLabel.includes(copy.pending.thumbnail),
      { deep: true },
    );
    expect(thumbnails).toHaveLength(2);
    // Grid cells are 31.5% wide with aspectRatio 1 → >44 px on a phone.
    expect(styleOf(thumbnails[0]).aspectRatio).toBe(1);
    expect(styleOf(thumbnails[0]).width).toBe('31.5%');

    const text = allText(root);
    expect(text).toContain(copy.pending.badge.scanned);
    expect(text).toContain(copy.pending.badge.unscanned);
  });

  it('LendingDetails: every control is labelled and borrower rows meet 44 px', async () => {
    const root = await renderScreen(<LendingDetails />);

    expectEveryControlLabelled(root);

    const row = findByTestID(root, 'lending-row-0');
    expect(row).toBeDefined();
    expect(styleOf(row).minHeight).toBeGreaterThanOrEqual(44);
    expect(row.props.accessibilityLabel).toContain('Asha');
  });

  it('Settings: every control is labelled', async () => {
    const root = await renderScreen(<SettingsScreen />);

    expectEveryControlLabelled(root);

    const text = allText(root);
    expect(text).toContain('Settings');
    expect(text).toContain('Monthly spending limit');
  });

  it('9.2a Settings: all four switches are named switches', async () => {
    const root = await renderScreen(<SettingsScreen />);

    const found = switches(root);
    expect(found).toHaveLength(4);
    expect(found.map((node: any) => node.props.accessibilityLabel)).toEqual(
      expect.arrayContaining([
        'Limit per month',
        copy.dailyReminders,
        copy.lockScreenDetails,
        copy.backupReminder,
      ]),
    );
    for (const node of found) {
      expect(node.props.accessible).toBe(true);
      expect(node.props.accessibilityRole).toBe('switch');
    }
  });

  it('9.2a Settings: reminder-time and quiet-hour controls are 44 px buttons', async () => {
    const root = await renderScreen(<SettingsScreen />);

    const timePills = controls(root).filter(
      (node: any) =>
        typeof node.props?.accessibilityLabel === 'string' &&
        node.props.accessibilityLabel.endsWith(copy.remove),
    );
    expect(timePills).toHaveLength(4);

    const quietPills = controls(root).filter(
      (node: any) =>
        typeof node.props?.accessibilityLabel === 'string' &&
        node.props.accessibilityLabel.startsWith('Quiet hours'),
    );
    expect(quietPills).toHaveLength(2);

    for (const node of [...timePills, ...quietPills]) {
      expect(node.props.accessibilityRole).toBe('button');
      expect(styleOf(node).minHeight).toBeGreaterThanOrEqual(44);
    }
  });

  it('9.2a TopBar: profile is a labelled 44 px button', async () => {
    const root = await renderScreen(<TopBar />);

    const profile = findByLabel(root, copy.profile);
    expect(profile).toBeDefined();
    expect(profile.props.accessibilityRole).toBe('button');
    expect(styleOf(profile).minHeight).toBeGreaterThanOrEqual(44);
  });
});
