import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../../ui/useTheme';
import { light } from '../../../ui/theme';
import { router } from 'expo-router';
import { PendingPod } from '../PendingPod';

const mockLoadAll = jest.fn();
const mockStartBatch = jest.fn();

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    router: { push: jest.fn(), back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
    useFocusEffect: (cb: any) => {
      React.useEffect(() => cb(), [cb]);
    },
  };
});

jest.mock('../../../data/pendingItems', () => ({
  loadAll: () => mockLoadAll(),
}));

jest.mock('../scanEngine', () => ({
  startBatch: (...args: any[]) => mockStartBatch(...args),
}));

const ITEM = {
  id: '1',
  imagePath: 'file:///1.jpg',
  originalName: null,
  capturedAt: 1,
  status: 'unscanned',
  scanResult: null,
  error: null,
  paymentId: null,
};

const SCANNED_ITEM = { ...ITEM, id: '2', status: 'scanned' };
const VERIFIED_ITEM = { ...ITEM, id: '3', status: 'verified' };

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

function findButton(root: any, label: string) {
  return root.root.findAll(
    (node: any) =>
      typeof node.props?.onPress === 'function' &&
      node.props?.accessibilityRole === 'button' &&
      textOf(node) === label,
    { deep: true },
  )[0];
}

function findText(root: any, label: string) {
  return root.root.findAll(
    (node: any) =>
      typeof node.type === 'string' &&
      node.type === 'Text' &&
      node.props.children === label,
    { deep: true },
  )[0];
}

function countBadge(root: any, label: string) {
  return root.root.findAll(
    (node: any) => node.props?.accessibilityLabel === label,
    { deep: true },
  )[0];
}

function thumbnails(root: any) {
  return root.root.findAll(
    (node: any) =>
      typeof node.props?.onPress === 'function' &&
      node.props?.accessibilityLabel === 'Pending receipt',
    { deep: true },
  );
}

function progressBar(root: any) {
  return root.root.findAll(
    (node: any) => {
      const style = node.props?.style;
      const styles = Array.isArray(style) ? style : [style];
      return styles.some((entry: any) => entry && entry.height === 16);
    },
    { deep: true },
  )[0];
}

function progressFill(root: any) {
  return root.root.findAll(
    (node: any) => {
      const style = node.props?.style;
      const styles = Array.isArray(style) ? style : [style];
      return styles.some(
        (entry: any) =>
          entry &&
          typeof entry.width === 'string' &&
          entry.width.endsWith('%'),
      );
    },
    { deep: true },
  )[0];
}

async function renderPod() {
  let root: any;
  await act(async () => {
    root = create(wrap(<PendingPod />));
  });
  return root;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockLoadAll.mockReset();
  mockStartBatch.mockReset();
  mockLoadAll.mockResolvedValue([ITEM]);
  mockStartBatch.mockResolvedValue(undefined);
});

describe('PendingPod', () => {
  it('labels the action "See all"', async () => {
    const root = await renderPod();

    expect(findButton(root, 'See all')).toBeTruthy();
    expect(findButton(root, 'Verify Pending')).toBeFalsy();
  });

  it('opens the Verify Pending grid when pressed', async () => {
    const root = await renderPod();

    act(() => {
      findButton(root, 'See all').props.onPress();
    });

    expect(router.push).toHaveBeenCalledWith('/pending/verify');
  });

  it('shows scan progress as plain full-contrast text while scanning', async () => {
    let progressCb: ((current: number, total: number) => void) | undefined;
    let resolveScan: () => void = () => {};
    mockStartBatch.mockImplementation(
      (onProgress: (current: number, total: number) => void) =>
        new Promise<void>((resolve) => {
          progressCb = onProgress;
          resolveScan = resolve;
        }),
    );

    const root = await renderPod();
    await act(async () => {
      findButton(root, 'Start scanning').props.onPress();
      await Promise.resolve();
      await Promise.resolve();
    });

    act(() => {
      progressCb?.(0, 2);
    });

    const progressText = findText(root, 'Scanning 0/2…');
    expect(progressText).toBeTruthy();
    const styles = Array.isArray(progressText.props.style)
      ? progressText.props.style
      : [progressText.props.style];
    expect(styles.some((entry: any) => entry && entry.color === light.text)).toBe(
      true,
    );
    expect(styles.some((entry: any) => entry && entry.opacity === 0.4)).toBe(
      false,
    );
    expect(findButton(root, 'Scanning 0/2…')).toBeFalsy();
    expect(progressBar(root)).toBeTruthy();
    expect(progressFill(root)).toBeTruthy();

    await act(async () => {
      resolveScan();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(findButton(root, 'Start scanning')).toBeTruthy();
    expect(findText(root, 'Scanning 0/2…')).toBeFalsy();
  });

  it('shows the scanned summary instead of the all-scanned placeholder when nothing is unscanned', async () => {
    mockLoadAll.mockResolvedValue([SCANNED_ITEM]);

    const root = await renderPod();

    expect(findText(root, '1 screenshot scanned')).toBeTruthy();
    expect(findText(root, 'All screenshots scanned')).toBeFalsy();
    expect(findButton(root, 'Start scanning')).toBeFalsy();
  });

  it('shows Start scanning and no placeholder while a row is unscanned', async () => {
    const root = await renderPod();

    expect(findButton(root, 'Start scanning')).toBeTruthy();
    expect(findText(root, 'All screenshots scanned')).toBeFalsy();
  });

  it('shows the empty summary and See all button with no pending rows', async () => {
    mockLoadAll.mockResolvedValue([]);

    const root = await renderPod();

    expect(findText(root, 'No screenshots scanned yet.')).toBeTruthy();
    expect(findButton(root, 'See all')).toBeTruthy();
    expect(findButton(root, 'Start scanning')).toBeFalsy();
    expect(thumbnails(root)).toHaveLength(0);

    act(() => {
      findButton(root, 'See all').props.onPress();
    });
    expect(router.push).toHaveBeenCalledWith('/pending/verify');
  });

  it('summarises scanned and verified rows when nothing is unscanned', async () => {
    mockLoadAll.mockResolvedValue([SCANNED_ITEM, VERIFIED_ITEM]);

    const root = await renderPod();

    expect(findText(root, '2 screenshots scanned')).toBeTruthy();
    expect(findButton(root, 'See all')).toBeTruthy();
    expect(findButton(root, 'Start scanning')).toBeFalsy();
    expect(thumbnails(root)).toHaveLength(0);
  });

  it('shows only unscanned thumbnails and counts them', async () => {
    mockLoadAll.mockResolvedValue([ITEM, SCANNED_ITEM, VERIFIED_ITEM]);

    const root = await renderPod();

    expect(countBadge(root, '1 pending receipt')).toBeTruthy();
    expect(countBadge(root, '3 pending receipts')).toBeFalsy();
    expect(thumbnails(root)).toHaveLength(1);
    expect(findButton(root, 'Start scanning')).toBeTruthy();
  });

  it('keeps the full pod when an unscanned row exists', async () => {
    mockLoadAll.mockResolvedValue([SCANNED_ITEM, ITEM]);

    const root = await renderPod();

    expect(findButton(root, 'Start scanning')).toBeTruthy();
    expect(findText(root, '2 screenshots scanned')).toBeFalsy();
    expect(findText(root, 'No screenshots scanned yet.')).toBeFalsy();
    expect(thumbnails(root)).toHaveLength(1);
    expect(countBadge(root, '1 pending receipt')).toBeTruthy();
  });
});
