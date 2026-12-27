import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../../ui/useTheme';
import { router } from 'expo-router';
import { PendingPod } from '../PendingPod';

const mockLoadAll = jest.fn();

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

const ITEM = {
  id: '1',
  imagePath: 'file:///1.jpg',
  originalName: null,
  capturedAt: 1,
  paymentId: null,
};

const ITEM_2 = { ...ITEM, id: '2', imagePath: 'file:///2.jpg', capturedAt: 2 };
const ITEM_3 = { ...ITEM, id: '3', imagePath: 'file:///3.jpg', capturedAt: 3, paymentId: 'p1' };
const ITEM_4 = { ...ITEM, id: '4', imagePath: 'file:///4.jpg', capturedAt: 4 };
const ITEM_5 = { ...ITEM, id: '5', imagePath: 'file:///5.jpg', capturedAt: 5 };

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
  mockLoadAll.mockResolvedValue([ITEM]);
});

describe('PendingPod', () => {
  it('labels the action "See all screenshots"', async () => {
    const root = await renderPod();

    expect(findButton(root, 'See all screenshots')).toBeTruthy();
    expect(findButton(root, 'Verify Pending')).toBeFalsy();
  });

  it('opens the Verify Pending grid when pressed', async () => {
    const root = await renderPod();

    act(() => {
      findButton(root, 'See all screenshots').props.onPress();
    });

    expect(router.push).toHaveBeenCalledWith('/pending/verify');
  });

  it('badge counts every stored screenshot, including linked ones', async () => {
    mockLoadAll.mockResolvedValue([ITEM, ITEM_2, ITEM_3]);

    const root = await renderPod();

    expect(countBadge(root, '3 pending receipts')).toBeTruthy();
    expect(thumbnails(root)).toHaveLength(3);
  });

  it('shows a thumbnail strip capped at four previews with a +N tile', async () => {
    mockLoadAll.mockResolvedValue([ITEM, ITEM_2, ITEM_3, ITEM_4, ITEM_5]);

    const root = await renderPod();

    expect(thumbnails(root)).toHaveLength(4);
    expect(allText(root)).toContain('+1');
    expect(countBadge(root, '5 pending receipts')).toBeTruthy();
  });

  it('opens the pending card for a thumbnail', async () => {
    const root = await renderPod();

    act(() => {
      thumbnails(root)[0].props.onPress();
    });

    expect(router.push).toHaveBeenCalledWith('/pending/card/1');
  });

  it('has no Start scanning button, progress or status text', async () => {
    mockLoadAll.mockResolvedValue([ITEM, ITEM_3]);

    const root = await renderPod();

    const text = allText(root);
    expect(findButton(root, 'Start scanning')).toBeFalsy();
    expect(text).not.toContain('Start scanning');
    expect(text).not.toContain('Scanning');
    expect(text).not.toContain('Not scanned');
    expect(text).not.toContain('Scanned');
    expect(findButton(root, 'See all screenshots')).toBeTruthy();
  });

  it('shows an empty state with badge 0 and See all screenshots', async () => {
    mockLoadAll.mockResolvedValue([]);

    const root = await renderPod();

    expect(countBadge(root, '0 pending receipts')).toBeTruthy();
    expect(findButton(root, 'See all screenshots')).toBeTruthy();
    expect(findButton(root, 'Start scanning')).toBeFalsy();
    expect(thumbnails(root)).toHaveLength(0);
    expect(allText(root)).not.toContain('No screenshots scanned yet.');
  });
});
