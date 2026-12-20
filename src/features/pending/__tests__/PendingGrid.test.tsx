import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../../ui/useTheme';
import { light } from '../../../ui/theme';
import { router } from 'expo-router';
import { PendingGrid } from '../PendingGrid';

const mockLoadAll = jest.fn();
const mockRemoveOne = jest.fn();
const mockScanIds = jest.fn();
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
  removeOne: (...args: any[]) => mockRemoveOne(...args),
}));

jest.mock('../scanEngine', () => ({
  startBatch: (...args: any[]) => mockStartBatch(...args),
  scanIds: (...args: any[]) => mockScanIds(...args),
}));

const ITEM_1 = {
  id: '1',
  imagePath: 'file:///1.jpg',
  originalName: null,
  capturedAt: 1,
  status: 'scanned',
  scanResult: null,
  error: null,
  paymentId: null,
};

const ITEM_2 = {
  id: '2',
  imagePath: 'file:///2.jpg',
  originalName: null,
  capturedAt: 2,
  status: 'unscanned',
  scanResult: null,
  error: null,
  paymentId: null,
};

const ITEM_3 = {
  id: '3',
  imagePath: 'file:///3.jpg',
  originalName: null,
  capturedAt: 3,
  status: 'unscanned',
  scanResult: null,
  error: null,
  paymentId: null,
};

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

async function renderGrid() {
  let root: any;
  await act(async () => {
    root = create(wrap(<PendingGrid />));
  });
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

function thumbnails(root: any) {
  return root.root.findAll(
    (node: any) =>
      typeof node.props?.onPress === 'function' &&
      typeof node.props?.onLongPress === 'function',
    { deep: true },
  );
}

function thumbText(thumb: any): string {
  return thumb
    .findAll(
      (node: any) => typeof node.type === 'string' && node.type === 'Text',
      { deep: true },
    )
    .map((node: any) =>
      Array.isArray(node.props.children)
        ? node.props.children.join('')
        : String(node.props.children ?? ''),
    )
    .join('|');
}

// The selection badge is the only numeric Text inside a thumbnail; the status
// Chip is a string.
function badgeOf(thumb: any): number | null {
  const nodes = thumb.findAll(
    (node: any) =>
      typeof node.type === 'string' &&
      node.type === 'Text' &&
      typeof node.props.children === 'number',
    { deep: true },
  );
  return nodes.length > 0 ? nodes[0].props.children : null;
}

function buttonNode(root: any, label: string) {
  return root.root.findAll(
    (node: any) =>
      node.props?.accessibilityRole === 'button' && textOf(node) === label,
    { deep: true },
  )[0];
}

const DATE_OPTIONS = { day: 'numeric', month: 'short', year: 'numeric' } as const;

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString('en-IN', DATE_OPTIONS);
}

function localTime(
  year: number,
  monthIndex: number,
  day: number,
  hours = 12,
  minutes = 0,
): number {
  return new Date(year, monthIndex, day, hours, minutes).getTime();
}

// Walk up from a thumbnail to the nearest ancestor that holds exactly one date
// header; that ancestor is the group the thumbnail was rendered under.
function headerForThumb(thumb: any, dates: string[]): string | null {
  let node = thumb;
  while (node) {
    const found = node.findAll(
      (n: any) =>
        typeof n.type === 'string' &&
        n.type === 'Text' &&
        typeof n.props.children === 'string' &&
        dates.includes(n.props.children),
      { deep: true },
    );
    if (found.length === 1) return found[0].props.children;
    if (found.length > 1) return null;
    node = node.parent;
  }
  return null;
}

// The progress fill is the only View with a percentage width inside the 16 px bar.
function progressBar(root: any) {
  return root.root.findAll(
    (node: any) => {
      const style = node.props?.style;
      const styles = Array.isArray(style) ? style : [style];
      return node.type === 'View' && styles.some(
        (entry: any) =>
          entry &&
          (entry.height === 16 || entry.height === '100%') &&
          typeof entry.width === 'string' &&
          entry.width.endsWith('%'),
      );
    },
    { deep: true },
  )[0];
}

beforeEach(() => {
  jest.clearAllMocks();
  mockLoadAll.mockReset();
  mockRemoveOne.mockReset();
  mockScanIds.mockReset();
  mockStartBatch.mockReset();
  mockLoadAll.mockResolvedValue([ITEM_1, ITEM_2]);
  mockRemoveOne.mockResolvedValue(undefined);
  mockScanIds.mockResolvedValue(undefined);
  mockStartBatch.mockResolvedValue(undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('PendingGrid multi-select', () => {
  it('normal tap routes to the card', async () => {
    const root = await renderGrid();

    act(() => {
      thumbnails(root)[0].props.onPress();
    });

    expect(router.push).toHaveBeenCalledWith('/pending/card/1');
  });

  it('long press enters selection mode and selects the thumbnail', async () => {
    const root = await renderGrid();

    act(() => {
      thumbnails(root)[0].props.onLongPress();
    });

    const text = allText(root);
    expect(text).toContain('1 selected');
    expect(findButton(root, 'Delete selected')).toBeTruthy();
    expect(findButton(root, 'Cancel selection')).toBeTruthy();
    expect(thumbnails(root)[0].props.accessibilityState.selected).toBe(true);
  });

  it('tapping a thumbnail while selecting toggles it without routing', async () => {
    const root = await renderGrid();

    act(() => {
      thumbnails(root)[0].props.onLongPress();
    });
    act(() => {
      thumbnails(root)[1].props.onPress();
    });
    expect(allText(root)).toContain('2 selected');

    act(() => {
      thumbnails(root)[1].props.onPress();
    });
    expect(allText(root)).toContain('1 selected');

    expect(router.push).not.toHaveBeenCalled();
  });

  it('deletes the selected screenshots after confirmation and exits selection', async () => {
    mockLoadAll
      .mockResolvedValueOnce([ITEM_1, ITEM_2, ITEM_3])
      .mockResolvedValueOnce([ITEM_3]);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((() => {}) as any);

    const root = await renderGrid();
    act(() => {
      thumbnails(root)[0].props.onLongPress();
    });
    act(() => {
      thumbnails(root)[1].props.onPress();
    });

    act(() => {
      findButton(root, 'Delete selected').props.onPress();
    });

    expect(alertSpy).toHaveBeenCalledTimes(1);
    const [title, message, buttons] = alertSpy.mock.calls[0] as any[];
    expect(title).toBe('Delete 2 screenshots?');
    expect(message).toBeUndefined();

    const deleteButton = buttons.find((b: any) => b.text === 'Delete');
    expect(deleteButton).toBeTruthy();
    await act(async () => {
      await deleteButton.onPress();
    });

    expect(mockRemoveOne).toHaveBeenCalledWith('1');
    expect(mockRemoveOne).toHaveBeenCalledWith('2');
    expect(allText(root)).not.toContain('2 selected');
    expect(findButton(root, 'Cancel selection')).toBeFalsy();

    act(() => {
      thumbnails(root)[0].props.onPress();
    });
    expect(router.push).toHaveBeenCalledWith('/pending/card/3');
  });

  it('Cancel selection exits without deleting anything', async () => {
    const root = await renderGrid();
    act(() => {
      thumbnails(root)[0].props.onLongPress();
    });

    act(() => {
      findButton(root, 'Cancel selection').props.onPress();
    });

    expect(mockRemoveOne).not.toHaveBeenCalled();
    expect(allText(root)).not.toContain('1 selected');

    act(() => {
      thumbnails(root)[0].props.onPress();
    });
    expect(router.push).toHaveBeenCalledWith('/pending/card/1');
  });

  it('numbers selected tiles in selection order and renumbers after deselect', async () => {
    const root = await renderGrid();

    act(() => {
      thumbnails(root)[0].props.onLongPress();
    });
    act(() => {
      thumbnails(root)[1].props.onPress();
    });

    expect(thumbText(thumbnails(root)[0])).toContain('1');
    expect(thumbText(thumbnails(root)[1])).toContain('2');

    act(() => {
      thumbnails(root)[0].props.onPress();
    });

    expect(thumbText(thumbnails(root)[0])).not.toContain('1');
    expect(thumbText(thumbnails(root)[1])).toContain('1');
    expect(thumbText(thumbnails(root)[1])).not.toContain('2');
  });

  it('deletes selected screenshots one at a time (no concurrent writes)', async () => {    let active = 0;
    let maxActive = 0;
    const deferred: Array<() => void> = [];
    mockRemoveOne.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          active += 1;
          maxActive = Math.max(maxActive, active);
          deferred.push(() => {
            active -= 1;
            resolve();
          });
        }),
    );
    jest.spyOn(Alert, 'alert').mockImplementation((() => {}) as any);

    const root = await renderGrid();
    act(() => {
      thumbnails(root)[0].props.onLongPress();
    });
    act(() => {
      thumbnails(root)[1].props.onPress();
    });
    act(() => {
      findButton(root, 'Delete selected').props.onPress();
    });
    const buttons = (Alert.alert as jest.Mock).mock.calls[0][2] as any[];
    const deleteButton = buttons.find((b: any) => b.text === 'Delete');

    let deletePromise: Promise<void>;
    await act(async () => {
      deletePromise = deleteButton.onPress();
      await Promise.resolve();
    });

    expect(mockRemoveOne).toHaveBeenCalledTimes(1);
    expect(mockRemoveOne).toHaveBeenCalledWith('1');
    expect(maxActive).toBe(1);

    await act(async () => {
      deferred[0]();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockRemoveOne).toHaveBeenCalledTimes(2);
    expect(mockRemoveOne).toHaveBeenCalledWith('2');
    expect(maxActive).toBe(1);

    await act(async () => {
      deferred[1]();
      await deletePromise;
    });
  });

  it('Select all selects every tile with numbered badges in grid order', async () => {
    mockLoadAll.mockResolvedValue([ITEM_1, ITEM_2, ITEM_3]);
    const root = await renderGrid();

    act(() => {
      thumbnails(root)[0].props.onLongPress();
    });
    act(() => {
      findButton(root, 'Select all').props.onPress();
    });

    expect(allText(root)).toContain('3 selected');
    expect(badgeOf(thumbnails(root)[0])).toBe(1);
    expect(badgeOf(thumbnails(root)[1])).toBe(2);
    expect(badgeOf(thumbnails(root)[2])).toBe(3);
    expect(findButton(root, 'Deselect all')).toBeTruthy();
    expect(findButton(root, 'Select all')).toBeFalsy();
    expect(findButton(root, 'Delete selected')).toBeTruthy();
  });

  it('header Select all enters selection mode with every tile selected', async () => {
    mockLoadAll.mockResolvedValue([ITEM_1, ITEM_2, ITEM_3]);
    const root = await renderGrid();

    expect(findButton(root, 'Select all')).toBeTruthy();
    expect(allText(root)).not.toContain('selected');

    act(() => {
      findButton(root, 'Select all').props.onPress();
    });

    expect(allText(root)).toContain('3 selected');
    expect(badgeOf(thumbnails(root)[0])).toBe(1);
    expect(badgeOf(thumbnails(root)[2])).toBe(3);
    expect(findButton(root, 'Deselect all')).toBeTruthy();
  });

  it('Deselect all clears every selection and disables Delete selected', async () => {
    mockLoadAll.mockResolvedValue([ITEM_1, ITEM_2, ITEM_3]);
    const root = await renderGrid();

    act(() => {
      thumbnails(root)[0].props.onLongPress();
    });
    act(() => {
      findButton(root, 'Select all').props.onPress();
    });
    act(() => {
      findButton(root, 'Deselect all').props.onPress();
    });

    expect(allText(root)).toContain('0 selected');
    expect(badgeOf(thumbnails(root)[0])).toBeNull();
    expect(badgeOf(thumbnails(root)[1])).toBeNull();
    expect(badgeOf(thumbnails(root)[2])).toBeNull();
    expect(findButton(root, 'Select all')).toBeTruthy();
    expect(findButton(root, 'Deselect all')).toBeFalsy();
    expect(buttonNode(root, 'Delete selected').props.onPress).toBeUndefined();
  });

  it('renders one date header per captured day, newest first, with thumbnails underneath', async () => {
    const newer = { ...ITEM_1, id: 'new', capturedAt: localTime(2026, 11, 3) };
    const older = { ...ITEM_2, id: 'old', capturedAt: localTime(2026, 11, 1) };
    mockLoadAll.mockResolvedValue([older, newer]);

    const root = await renderGrid();

    const newerHeader = formatDate(newer.capturedAt);
    const olderHeader = formatDate(older.capturedAt);
    const text = allText(root);
    expect(text).toContain(newerHeader);
    expect(text).toContain(olderHeader);
    expect(text.indexOf(newerHeader)).toBeLessThan(text.indexOf(olderHeader));

    expect(thumbnails(root)).toHaveLength(2);
    expect(headerForThumb(thumbnails(root)[0], [newerHeader, olderHeader])).toBe(
      newerHeader,
    );
    expect(headerForThumb(thumbnails(root)[1], [newerHeader, olderHeader])).toBe(
      olderHeader,
    );
  });

  it('selects and deletes across date groups', async () => {
    const newer = { ...ITEM_1, id: 'new', capturedAt: localTime(2026, 11, 3) };
    const older = { ...ITEM_2, id: 'old', capturedAt: localTime(2026, 11, 1) };
    mockLoadAll.mockResolvedValue([older, newer]);
    jest.spyOn(Alert, 'alert').mockImplementation((() => {}) as any);

    const root = await renderGrid();
    act(() => {
      thumbnails(root)[0].props.onLongPress();
    });
    act(() => {
      thumbnails(root)[1].props.onPress();
    });

    expect(allText(root)).toContain('2 selected');
    expect(badgeOf(thumbnails(root)[0])).toBe(1);
    expect(badgeOf(thumbnails(root)[1])).toBe(2);

    act(() => {
      findButton(root, 'Delete selected').props.onPress();
    });
    const buttons = (Alert.alert as jest.Mock).mock.calls[0][2] as any[];
    const deleteButton = buttons.find((b: any) => b.text === 'Delete');
    await act(async () => {
      await deleteButton.onPress();
    });

    expect(mockRemoveOne).toHaveBeenNthCalledWith(1, 'new');
    expect(mockRemoveOne).toHaveBeenNthCalledWith(2, 'old');
  });

  it('Scan selected is disabled until a selected row is unscanned', async () => {
    const root = await renderGrid();

    act(() => {
      thumbnails(root)[0].props.onLongPress();
    });

    expect(buttonNode(root, 'Scan selected')).toBeTruthy();
    expect(buttonNode(root, 'Scan selected').props.onPress).toBeUndefined();

    act(() => {
      thumbnails(root)[1].props.onPress();
    });

    expect(buttonNode(root, 'Scan selected').props.onPress).toEqual(
      expect.any(Function),
    );
  });

  it('Scan selected scans only the eligible ids, then exits selection and reloads', async () => {
    const root = await renderGrid();

    act(() => {
      thumbnails(root)[0].props.onLongPress();
    });
    act(() => {
      thumbnails(root)[1].props.onPress();
    });
    await act(async () => {
      await buttonNode(root, 'Scan selected').props.onPress();
    });

    expect(mockScanIds).toHaveBeenCalledTimes(1);
    expect(mockScanIds).toHaveBeenCalledWith(['2'], expect.any(Function));
    expect(allText(root)).not.toContain('2 selected');
    expect(findButton(root, 'Cancel selection')).toBeFalsy();
    expect(allText(root)).toContain(formatDate(ITEM_1.capturedAt));
    expect(thumbnails(root)).toHaveLength(2);
  });

  it('hides Start scanning while selecting and shows Scan selected instead', async () => {
    const root = await renderGrid();

    expect(findButton(root, 'Start scanning')).toBeTruthy();

    act(() => {
      thumbnails(root)[0].props.onLongPress();
    });

    expect(findButton(root, 'Start scanning')).toBeFalsy();
    expect(buttonNode(root, 'Scan selected')).toBeTruthy();
  });

  it('brings Start scanning back after Cancel selection', async () => {
    const root = await renderGrid();

    act(() => {
      thumbnails(root)[0].props.onLongPress();
    });
    act(() => {
      findButton(root, 'Cancel selection').props.onPress();
    });

    expect(findButton(root, 'Start scanning')).toBeTruthy();
  });

  it('keeps the progress bar visible during a Scan-selected run', async () => {
    let resolveScan: () => void = () => {};
    mockScanIds.mockImplementation(
      (_ids: string[], onProgress: (current: number, total: number) => void) =>
        new Promise<void>((resolve) => {
          onProgress(1, 2);
          resolveScan = resolve;
        }),
    );

    const root = await renderGrid();
    act(() => {
      thumbnails(root)[1].props.onLongPress();
    });
    await act(async () => {
      buttonNode(root, 'Scan selected').props.onPress();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(buttonNode(root, 'Cancel selection')).toBeTruthy();
    expect(findButton(root, 'Start scanning')).toBeFalsy();
    expect(progressBar(root)).toBeTruthy();

    await act(async () => {
      resolveScan();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(findButton(root, 'Cancel selection')).toBeFalsy();
    expect(findButton(root, 'Start scanning')).toBeTruthy();
    expect(progressBar(root)).toBeFalsy();
  });

  it('shows scan-all progress as plain full-contrast text while scanning', async () => {
    let progressCb: ((current: number, total: number) => void) | undefined;
    let resolveScan: () => void = () => {};
    mockStartBatch.mockImplementation(
      (onProgress: (current: number, total: number) => void) =>
        new Promise<void>((resolve) => {
          progressCb = onProgress;
          resolveScan = resolve;
        }),
    );

    const root = await renderGrid();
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

    await act(async () => {
      resolveScan();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(findButton(root, 'Start scanning')).toBeTruthy();
    expect(findText(root, 'Scanning 0/2…')).toBeFalsy();
  });

  it('shows the all-scanned placeholder when no row is unscanned', async () => {
    mockLoadAll.mockResolvedValue([ITEM_1]);

    const root = await renderGrid();

    expect(findText(root, 'All screenshots scanned')).toBeTruthy();
    expect(findButton(root, 'Start scanning')).toBeFalsy();
  });

  it('shows Start scanning and no placeholder while a row is unscanned', async () => {
    const root = await renderGrid();

    expect(findButton(root, 'Start scanning')).toBeTruthy();
    expect(findText(root, 'All screenshots scanned')).toBeFalsy();
  });
});
