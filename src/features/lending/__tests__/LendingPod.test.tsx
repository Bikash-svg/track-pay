import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../../ui/useTheme';
import { LendingPod } from '../LendingPod';
import HomeScreen from '../../../../app/(tabs)/index';
import AnalyticsScreen from '../../../../app/(tabs)/analytics';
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

function findMiniList(root: any) {
  return root.root.findAll(
    (node: any) => node.props?.testID === 'lending-mini-list',
    { deep: true },
  )[0];
}

function countMiniCards(root: any): number {
  return root.root.findAll(
    (node: any) =>
      typeof node.type === 'string' &&
      typeof node.props?.testID === 'string' &&
      node.props.testID.startsWith('lending-mini-') &&
      node.props.testID !== 'lending-mini-list',
    { deep: true },
  ).length;
}

function findMiniCard(root: any, index: number) {
  return root.root.findAll(
    (node: any) => node.props?.testID === `lending-mini-${index}`,
    { deep: true },
  )[0];
}

/** Walk the ancestor chain looking for a Pressable/tappable ancestor. */
function hasPressableAncestor(node: any): boolean {
  let current = node?.parent ?? null;
  while (current) {
    if (
      current.props &&
      (current.props.accessibilityRole === 'button' ||
        typeof current.props.onPress === 'function')
    ) {
      return true;
    }
    current = current.parent ?? null;
  }
  return false;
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

  it('opens the lending details route when pressed', async () => {
    const root = await renderAsync(<LendingPod />);
    const pod = findPressable(root, copy.lending.title);
    expect(pod).toBeTruthy();

    act(() => {
      pod.props.onPress();
    });

    expect(mockPush).toHaveBeenCalledWith('/lending');
  });

  it('puts the tap target and its label on the header row', async () => {
    const root = await renderAsync(<LendingPod showBorrowers />);
    const header = findPressable(root, copy.lending.title);

    expect(header).toBeTruthy();
    expect(header.props.accessibilityRole).toBe('button');
    expect(header.props.accessibilityLabel).toBe(
      `${copy.lending.title}, ${copy.lending.total} ₹130`,
    );

    act(() => {
      header.props.onPress();
    });
    expect(mockPush).toHaveBeenCalledWith('/lending');

    // The mini-list is separate from the tap target, so it can scroll.
    const miniList = findMiniList(root);
    expect(miniList).toBeTruthy();
    expect(hasPressableAncestor(miniList)).toBe(false);
  });

  it('keeps mini cards display-only (no per-card onPress)', async () => {
    const root = await renderAsync(<LendingPod showBorrowers />);

    for (let index = 0; index < countMiniCards(root); index += 1) {
      const card = findMiniCard(root, index);
      expect(card).toBeTruthy();
      expect(typeof card.props.onPress).not.toBe('function');
    }
    expect(hasPressableAncestor(findMiniCard(root, 0))).toBe(false);
  });

  it('shows the empty copy and ₹0 when there are no records', async () => {
    mockLoadLendings.mockResolvedValue([]);
    const root = await renderAsync(<LendingPod />);
    const json = JSON.stringify(root.toJSON());
    expect(json).toContain(copy.lending.empty);
    expect(json).toContain('₹0');
    expect(findPressable(root, copy.lending.title)).toBeTruthy();
  });

  it('shows a horizontal mini-list with every borrower when showBorrowers is set', async () => {
    const root = await renderAsync(<LendingPod showBorrowers />);
    const miniList = findMiniList(root);
    expect(miniList).toBeTruthy();
    expect(miniList.props.horizontal).toBe(true);

    const json = JSON.stringify(root.toJSON());
    expect(countMiniCards(root)).toBe(2);
    expect(json).toContain('Asha');
    expect(json).toContain('Ravi');
    // Asha owes ₹100, Ravi ₹30.
    expect(json).toContain('₹100');
    expect(json).toContain('₹30');
  });

  it('shows one mini card per borrower with no cap', async () => {
    mockLoadLendings.mockResolvedValue(
      Array.from({ length: 7 }, (_, index) =>
        makeRecord({
          id: `l${index}`,
          borrowerName: `Borrower ${index + 1}`,
          amountPaise: (index + 1) * 1000,
        }),
      ),
    );

    const root = await renderAsync(<LendingPod showBorrowers />);
    expect(countMiniCards(root)).toBe(7);
  });

  it('has no mini-list without showBorrowers', async () => {
    const root = await renderAsync(<LendingPod />);
    expect(findMiniList(root)).toBeUndefined();
    expect(countMiniCards(root)).toBe(0);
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

  it('opens /lending from the Home pod', async () => {
    const root = await renderAsync(<HomeScreen />);
    const pod = findPressable(root, copy.lending.title);
    expect(pod).toBeTruthy();

    act(() => {
      pod.props.onPress();
    });

    expect(mockPush).toHaveBeenCalledWith('/lending');
  });

  it('renders no borrower mini-list on Home', async () => {
    const root = await renderAsync(<HomeScreen />);
    expect(findMiniList(root)).toBeUndefined();
  });
});

describe('Analytics screen lending pod placement', () => {
  it('renders the compact pod with mini-list before the trajectory chart', async () => {
    const root = await renderAsync(<AnalyticsScreen />);
    const json = JSON.stringify(root.toJSON());

    expect(json).toContain(copy.lending.title);
    expect(findMiniList(root)).toBeTruthy();
    expect(countMiniCards(root)).toBe(2);
    expect(json).toContain('₹130');

    const podIndex = json.indexOf(copy.lending.title);
    const chartIndex = json.indexOf('trajectory-chart');
    expect(podIndex).toBeGreaterThanOrEqual(0);
    expect(chartIndex).toBeGreaterThan(podIndex);
  });

  it('opens /lending from the Analytics pod', async () => {
    const root = await renderAsync(<AnalyticsScreen />);
    const pod = findPressable(root, copy.lending.title);
    expect(pod).toBeTruthy();

    act(() => {
      pod.props.onPress();
    });

    expect(mockPush).toHaveBeenCalledWith('/lending');
  });
});
