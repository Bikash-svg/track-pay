import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../../ui/useTheme';
import { LendingSection } from '../LendingSection';
import AnalyticsScreen from '../../../../app/(tabs)/analytics';
import { copy } from '../../../ui/copy';
import type { LendingRecord } from '../../../data/lending';

const mockLoadLendings = jest.fn();

jest.mock('../../../data/lending', () => ({
  loadLendings: () => mockLoadLendings(),
}));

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

beforeEach(() => {
  jest.clearAllMocks();
  mockLoadLendings.mockResolvedValue(RECORDS);
});

describe('LendingSection', () => {
  it('shows the total, one row per borrower and a progress bar per row', async () => {
    const root = await renderAsync(<LendingSection />);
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

    const root = await renderAsync(<LendingSection />);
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

  it('shows the empty state and ₹0 when there are no records', async () => {
    mockLoadLendings.mockResolvedValue([]);
    const root = await renderAsync(<LendingSection />);
    const json = JSON.stringify(root.toJSON());

    expect(json).toContain(copy.lending.title);
    expect(json).toContain(`${copy.lending.total} ₹0`);
    expect(json).toContain(copy.lending.empty);
    expect(countRows(root)).toBe(0);
  });
});

describe('Analytics screen lending section placement', () => {
  it('renders the lending section before the trajectory chart', async () => {
    const root = await renderAsync(<AnalyticsScreen />);
    const json = JSON.stringify(root.toJSON());
    const sectionIndex = json.indexOf(copy.lending.title);
    const chartIndex = json.indexOf('trajectory-chart');
    expect(sectionIndex).toBeGreaterThanOrEqual(0);
    expect(chartIndex).toBeGreaterThan(sectionIndex);
  });
});
