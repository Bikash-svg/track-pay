// Step 9.2b — tab swipe overlay tests.
//
// The real overlay uses react-native-gesture-handler pan gestures. This test
// replaces the gesture module with a tiny fake so the overlay's wiring can be
// checked without a device: each edge zone exposes its pan callback on the
// rendered view, and the test drives onEnd directly.

import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;

const mockPans: any[] = [];
let mockPathname = '/';
const mockNavigate = jest.fn();

jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const makePan = () => {
    const pan: any = {
      activeOffsetX: jest.fn(() => pan),
      failOffsetY: jest.fn(() => pan),
      runOnJS: jest.fn(() => pan),
      onEnd: jest.fn((cb: any) => {
        pan.endCallback = cb;
        return pan;
      }),
    };
    mockPans.push(pan);
    return pan;
  };
  return {
    Gesture: { Pan: () => makePan() },
    GestureDetector: ({ children, gesture }: any) =>
      React.cloneElement(children, { __gesture: gesture }),
    GestureHandlerRootView: ({ children }: any) =>
      React.createElement(React.Fragment, null, children),
  };
});

jest.mock('expo-router', () => ({
  router: { navigate: (...args: any[]) => mockNavigate(...args) },
  usePathname: () => mockPathname,
}));

import { TabSwipeNav } from '../TabSwipeNav';

function render() {
  let root: any;
  act(() => {
    root = create(
      <TabSwipeNav>
        <></>
      </TabSwipeNav>,
    );
  });
  return root;
}

function edge(root: any, side: 'left' | 'right') {
  return root.root.find(
    (node: any) => node.props?.testID === `tab-swipe-${side}-edge`,
  );
}

function swipe(root: any, side: 'left' | 'right', translationX: number, translationY = 0) {
  const zone = edge(root, side);
  act(() => {
    zone.props.__gesture.endCallback({ translationX, translationY });
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockPans.length = 0;
  mockPathname = '/';
});

describe('9.2b TabSwipeNav overlay', () => {
  it('renders a left and a right edge zone', () => {
    const root = render();
    expect(
      root.root.findAll(
        (node: any) => node.props?.testID === 'tab-swipe-left-edge',
      ).length,
    ).toBeGreaterThan(0);
    expect(
      root.root.findAll(
        (node: any) => node.props?.testID === 'tab-swipe-right-edge',
      ).length,
    ).toBeGreaterThan(0);
  });

  it('swiping left at the right edge goes to the next tab', () => {
    const root = render();
    swipe(root, 'right', -80);
    expect(mockNavigate).toHaveBeenCalledWith('/analytics');
  });

  it('swiping right at the left edge goes to the previous tab', () => {
    mockPathname = '/analytics';
    const root = render();
    swipe(root, 'left', 80);
    expect(mockNavigate).toHaveBeenCalledWith('/');
  });

  it('advances through all four tabs in order', () => {
    for (const path of ['/', '/analytics', '/history']) {
      mockPathname = path;
      const root = render();
      swipe(root, 'right', -80);
    }

    expect(mockNavigate.mock.calls.map((call) => call[0])).toEqual([
      '/analytics',
      '/history',
      '/settings',
    ]);
  });

  it('ignores a swipe shorter than the threshold', () => {
    const root = render();
    swipe(root, 'right', -20);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('ignores a mostly vertical drag', () => {
    const root = render();
    swipe(root, 'right', -60, 120);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('stays put at the last tab', () => {
    mockPathname = '/settings';
    const root = render();
    swipe(root, 'right', -80);
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
