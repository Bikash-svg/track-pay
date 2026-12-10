import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../../ui/useTheme';
import { LendingPod } from '../LendingPod';
import HomeScreen from '../../../../app/(tabs)/index';
import { copy } from '../../../ui/copy';
import type { LendingRecord } from '../../../data/lending';

const mockLoadLendings = jest.fn();
const mockPush = jest.fn();

jest.mock('../../../data/lending', () => ({
  loadLendings: () => mockLoadLendings(),
}));

jest.mock('expo-router', () => ({
  router: { push: (...args: any[]) => mockPush(...args) },
  useFocusEffect: (cb: any) => {
    if (typeof cb === 'function') cb();
  },
}));

// HomeScreen pulls in heavy native modules (scanEngine -> notifee / paddleOcr)
// that are not part of this step; stub the pod out so Home renders cleanly.
jest.mock('../../pending/PendingPod', () => ({
  PendingPod: () => null,
}));

jest.mock('../../../data/payments', () => ({
  usePayments: () => ({
    payments: [],
    addPayment: jest.fn(),
    updatePayment: jest.fn(),
  }),
}));

jest.mock('../../../data/settings', () => ({
  getProfile: jest.fn().mockResolvedValue({ firstName: null }),
  getLimit: jest.fn().mockResolvedValue(null),
  getTheme: jest.fn().mockResolvedValue(null),
  setTheme: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../../ui/DialogProvider', () => ({
  useDialog: () => ({ open: jest.fn(), close: jest.fn() }),
}));

jest.mock('../../../ui/PendingCountProvider', () => ({
  usePendingCount: () => ({ pendingCount: 0, setPendingCount: jest.fn() }),
}));

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(),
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
  makeRecord(),
  makeRecord({ id: 'l2', borrowerName: 'Ravi', amountPaise: 5000, repaidPaise: 2000 }),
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

function findPressable(root: any, label: string) {
  return root.root.findAll(
    (node: any) =>
      node.props?.accessibilityRole === 'button' &&
      typeof node.props?.accessibilityLabel === 'string' &&
      node.props.accessibilityLabel.startsWith(label) &&
      typeof node.props?.onPress === 'function',
    { deep: true },
  )[0];
}

beforeEach(() => {
  jest.clearAllMocks();
  mockLoadLendings.mockResolvedValue(RECORDS);
});

describe('LendingPod', () => {
  it('shows the total pending across all lending records', async () => {
    const root = await renderAsync(<LendingPod />);
    const json = JSON.stringify(root.toJSON());
    expect(json).toContain(copy.lending.title);
    // 10000 + (5000 - 2000) = 13000 paise.
    expect(json).toContain('₹130');
  });

  it('opens Analytics when pressed', async () => {
    const root = await renderAsync(<LendingPod />);
    const pod = findPressable(root, copy.lending.title);
    expect(pod).toBeTruthy();

    act(() => {
      pod.props.onPress();
    });

    expect(mockPush).toHaveBeenCalledWith('/analytics');
  });

  it('shows the empty copy and ₹0 when there are no records', async () => {
    mockLoadLendings.mockResolvedValue([]);
    const root = await renderAsync(<LendingPod />);
    const json = JSON.stringify(root.toJSON());
    expect(json).toContain(copy.lending.empty);
    expect(json).toContain('₹0');
    expect(findPressable(root, copy.lending.title)).toBeTruthy();
  });
});

describe('Home screen lending pod placement', () => {
  it('renders the lending pod above the History link', async () => {
    const root = await renderAsync(<HomeScreen />);
    const json = JSON.stringify(root.toJSON());
    const podIndex = json.indexOf(copy.lending.title);
    const historyIndex = json.lastIndexOf(copy.history);
    expect(podIndex).toBeGreaterThanOrEqual(0);
    expect(historyIndex).toBeGreaterThan(podIndex);
  });
});
