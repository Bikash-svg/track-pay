import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import fs from 'fs';
import path from 'path';
import { PixelRatio, StyleSheet, Switch, View } from 'react-native';
import { ThemeProvider } from '../useTheme';
import { layout, spacing } from '../theme';
import { LimitSection } from '../../features/settings/LimitSection';
import { setStorage } from '../../data/settings';

function read(relPath: string): string {
  return fs.readFileSync(path.join(process.cwd(), relPath), 'utf8');
}

function sliceBetween(src: string, start: string, end: string): string {
  const from = src.indexOf(start);
  expect(from).toBeGreaterThan(-1);
  const to = src.indexOf(end, from);
  expect(to).toBeGreaterThan(from);
  return src.slice(from, to);
}

function makeStorage() {
  return {
    getItem: async () => null,
    setItem: async () => {},
    removeItem: async () => {},
  };
}

function renderLimit() {
  let root: any;
  act(() => {
    root = create(
      <ThemeProvider>
        <LimitSection />
      </ThemeProvider>,
    );
  });
  const switcher = root.root.find(
    (node: any) =>
      node.type === Switch &&
      typeof node.props?.onValueChange === 'function',
  );
  act(() => {
    switcher.props.onValueChange(true);
  });
  return root;
}

function textOf(node: any): string {
  if (typeof node === 'string') return node;
  if (!node || typeof node !== 'object') return '';
  let out = '';
  const children = Array.isArray(node.props?.children)
    ? node.props.children
    : [node.props?.children];
  for (const child of children) out += textOf(child);
  return out;
}

describe('A 9.9 130% font clipping/wrapping fixes', () => {
  beforeEach(() => {
    setStorage(makeStorage());
  });

  it('PendingGrid header row wraps instead of clipping Select all', () => {
    const src = read('src/features/pending/PendingGrid.tsx');
    const selectAllIdx = src.indexOf('onPress={handleSelectAllFromHeader}');
    expect(selectAllIdx).toBeGreaterThan(-1);
    const rowStart = src.lastIndexOf('<View', selectAllIdx);
    const rowEnd = src.indexOf('</View>', selectAllIdx) + '</View>'.length;
    const row = src.slice(rowStart, rowEnd);
    expect(row).toMatch(/flexWrap:\s*'wrap'/);
    expect(row).toMatch(/flexShrink:\s*1/);
  });

  it('MonthGroup Spent label wraps inside the month header instead of being clipped', () => {
    const src = read('src/features/history/MonthGroup.tsx');
    const headerStart = src.indexOf('testID="month-group-header"');
    expect(headerStart).toBeGreaterThan(-1);
    const headerClose = src.indexOf('testID={`month-select-all-', headerStart);
    expect(headerClose).toBeGreaterThan(headerStart);
    const header = src.slice(headerStart, headerClose);
    const styleStart = header.indexOf('style={{');
    const styleEnd = header.indexOf('}}', styleStart);
    expect(styleStart).toBeGreaterThan(-1);
    expect(styleEnd).toBeGreaterThan(styleStart);
    const pressableStyle = header.slice(styleStart, styleEnd);
    expect(pressableStyle).toMatch(/flexWrap:\s*'wrap'/);
    // The Spent text must stay readable on its own wrapped line.
    const spentStart = header.indexOf('`Spent ${formatMoney(monthTotal)}`');
    expect(spentStart).toBeGreaterThan(-1);
    const spentText = header.slice(header.lastIndexOf('<Text', spentStart), spentStart);
    expect(spentText).not.toMatch(/numberOfLines/);
  });

  it('GlanceTile value does not break mid-word at large font sizes', () => {
    const src = read('app/(tabs)/index.tsx');
    const glance = sliceBetween(src, 'function GlanceTile', 'export default function HomeScreen');
    expect(glance).toMatch(/numberOfLines:\s*1/);
    expect(glance).toMatch(/adjustsFontSizeToFit:\s*true/);
  });

  it('LimitSection quick-step buttons stay single-line and keep 44 px targets at 130%', () => {
    const spy = jest.spyOn(PixelRatio, 'getFontScale').mockReturnValue(1.3);
    try {
      const root = renderLimit();
      const buttons = root.root.findAll(
        (node: any) =>
          typeof node.props?.onPress === 'function' &&
          typeof node.props?.style === 'object' &&
          ['+₹2,000', '+₹5,000', '−₹1,000'].some((label) => textOf(node).includes(label)),
        { deep: true },
      );
      expect(buttons.length).toBeGreaterThanOrEqual(3);
      for (const label of ['+₹2,000', '+₹5,000', '−₹1,000']) {
        const button = buttons.find((node: any) => textOf(node).includes(label));
        expect(button).toBeTruthy();
        const style = StyleSheet.flatten(button.props.style) as any;
        expect(style.minHeight).toBeGreaterThanOrEqual(layout.minTarget);
        expect(style.flexGrow).toBe(1);
        expect(style.flexShrink).toBe(1);
      }
      const wrapRows = root.root.findAll(
        (node: any) => {
          if (node.type !== View) return false;
          const style = StyleSheet.flatten(node.props?.style) as any;
          return (
            style?.flexDirection === 'row' &&
            style?.flexWrap === 'wrap' &&
            style?.gap === spacing.sm
          );
        },
        { deep: true },
      );
      expect(wrapRows.length).toBeGreaterThan(0);
    } finally {
      spy.mockRestore();
    }
  });

  it('keeps the 100% LimitSection quick-step style unchanged', () => {
    const spy = jest.spyOn(PixelRatio, 'getFontScale').mockReturnValue(1);
    try {
      const root = renderLimit();
      const buttons = root.root.findAll(
        (node: any) =>
          typeof node.props?.onPress === 'function' &&
          typeof node.props?.style === 'object' &&
          ['+₹2,000', '+₹5,000', '−₹1,000'].some((label) => textOf(node).includes(label)),
        { deep: true },
      );
      for (const label of ['+₹2,000', '+₹5,000', '−₹1,000']) {
        const button = buttons.find((node: any) => textOf(node).includes(label));
        expect(button).toBeTruthy();
        const style = StyleSheet.flatten(button.props.style) as any;
        expect(style.flex).toBe(1);
        expect(style.flexGrow).toBeUndefined();
        expect(style.minHeight).toBeGreaterThanOrEqual(layout.minTarget);
      }
      const wrapRows = root.root.findAll(
        (node: any) => {
          if (node.type !== View) return false;
          const style = StyleSheet.flatten(node.props?.style) as any;
          return style?.flexWrap === 'wrap';
        },
        { deep: true },
      );
      expect(wrapRows.length).toBe(0);
    } finally {
      spy.mockRestore();
    }
  });
});
