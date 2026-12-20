import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { ScrollView, StyleSheet, Text as RNText, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import fs from 'fs';
import path from 'path';
import { ThemeProvider } from '../useTheme';
import { Screen } from '../Screen';
import { Card } from '../Card';

function read(relPath: string): string {
  return fs.readFileSync(path.join(process.cwd(), relPath), 'utf8');
}

const PRIMITIVES = [
  'src/ui/Screen.tsx',
  'src/ui/Card.tsx',
  'src/ui/Field.tsx',
  'src/ui/Button.tsx',
  'src/ui/Chip.tsx',
  'src/ui/TabBar.tsx',
  'src/ui/Dialog.tsx',
  'src/ui/PayRow.tsx',
  'src/ui/SpendCard.tsx',
  'src/ui/PaymentFormDialog.tsx',
];

const SCREENS = [
  'app/(tabs)/index.tsx',
  'app/(tabs)/analytics.tsx',
  'app/(tabs)/history.tsx',
  'app/(tabs)/settings.tsx',
  'src/features/pending/PendingGrid.tsx',
  'src/features/pending/PendingCard.tsx',
  'src/features/pending/PendingPod.tsx',
  'src/features/lending/LendingDetails.tsx',
  'src/features/lending/LendingPod.tsx',
  'src/features/history/MonthGroup.tsx',
  'src/features/settings/LimitSection.tsx',
  'src/features/settings/RemindersSection.tsx',
  'src/features/settings/DataSection.tsx',
  'src/features/settings/ThemeSection.tsx',
  'src/features/settings/ProfileSection.tsx',
  'src/features/analytics/TopPayees.tsx',
  'src/features/analytics/WeekdayBars.tsx',
  'src/features/analytics/MonthlyTrend.tsx',
  'src/features/analytics/MonthCalendar.tsx',
  'src/features/analytics/CategoryBars.tsx',
];

describe('A 9.5 responsive layout', () => {
  it('uses width-aware maxWidth tokens or percentages in primitives', () => {
    expect(read('src/ui/Dialog.tsx')).toContain('maxWidth: layout.dialogMaxWidth');
    expect(read('src/ui/Field.tsx')).toContain("maxWidth: '100%'");
    expect(read('src/ui/Button.tsx')).toContain("maxWidth: '100%'");
    expect(read('src/ui/Chip.tsx')).toContain("maxWidth: '100%'");
    expect(read('src/ui/PaymentFormDialog.tsx')).toContain("maxWidth: '100%'");
  });

  it('keeps Screen and Card free of global centering wrappers', () => {
    const screenSrc = read('src/ui/Screen.tsx');
    expect(screenSrc).toContain("import { spacing } from './theme'");
    expect(screenSrc).not.toContain('maxWidth');
    expect(screenSrc).not.toContain('alignSelf');
    const cardSrc = read('src/ui/Card.tsx');
    expect(cardSrc).not.toContain('maxWidth');
    expect(cardSrc).not.toContain('flexShrink');
  });

  it('wraps chip and row containers instead of letting them overflow', () => {
    expect(read('src/ui/Button.tsx')).toContain("flexWrap: 'wrap'");
    expect(read('src/ui/Chip.tsx')).toContain("flexWrap: 'wrap'");
    expect(read('src/ui/TabBar.tsx')).toContain("flexWrap: 'wrap'");
    expect(read('src/ui/Dialog.tsx')).toContain("flexWrap: 'wrap'");
    expect(read('src/ui/PaymentFormDialog.tsx')).toContain("flexWrap: 'wrap'");
    expect(read('src/features/pending/PendingCard.tsx')).toContain("flexWrap: 'wrap'");
    expect(read('src/features/pending/PendingGrid.tsx')).toContain("flexWrap: 'wrap'");
    expect(read('src/features/history/MonthGroup.tsx')).toContain("flexWrap: 'wrap'");
    expect(read('app/(tabs)/history.tsx')).toContain("flexWrap: 'wrap'");
    expect(read('app/(tabs)/index.tsx')).toContain("flexWrap: 'wrap'");
    expect(read('src/features/settings/LimitSection.tsx')).toContain("flexWrap: 'wrap'");
    expect(read('src/features/settings/ThemeSection.tsx')).toContain("flexWrap: 'wrap'");
    expect(read('src/features/settings/DataSection.tsx')).toContain("flexWrap: 'wrap'");
    expect(read('src/features/settings/RemindersSection.tsx')).toContain("flexWrap: 'wrap'");
    expect(read('src/features/analytics/TopPayees.tsx')).toContain("flexWrap: 'wrap'");
  });

  it('lets labels shrink and wrap instead of clipping', () => {
    expect(read('src/ui/Button.tsx')).toContain('flexShrink: 1');
    expect(read('src/ui/Chip.tsx')).toContain('flexShrink: 1');
    expect(read('src/ui/TabBar.tsx')).toContain('flexShrink: 1');
    expect(read('src/ui/Field.tsx')).toContain('flexShrink: 1');
    expect(read('src/ui/PayRow.tsx')).toContain('flexShrink: 1');
  });

  it('PendingCard uses useWindowDimensions instead of a module-load screenWidth', () => {
    const src = read('src/features/pending/PendingCard.tsx');
    expect(src).toContain('useWindowDimensions');
    expect(src).toMatch(/useWindowDimensions\(\)/);
    expect(src).not.toContain("Dimensions.get('window')");
    expect(src).not.toMatch(/const\s+screenWidth\s*=/);
  });

  it('History stacks the selection pod buttons on narrow widths', () => {
    const src = read('app/(tabs)/history.tsx');
    expect(src).toMatch(/useWindowDimensions\(\)/);
    expect(src).toMatch(/'column'\s*:\s*'row'/);
  });

  it('has no fixed hardcoded widths that clip on 320px screens', () => {
    const offenders: string[] = [];
    for (const file of [...PRIMITIVES, ...SCREENS]) {
      const src = read(file);
      const matches = src.matchAll(/(?:max|min)?[wW]idth:\s*(\d{3,})/g);
      for (const match of matches) {
        offenders.push(`${file}: ${match[0]}`);
      }
      const dimensions = src.match(/Dimensions\.get\(/g);
      if (dimensions) offenders.push(`${file}: Dimensions.get(`);
    }
    expect(offenders).toEqual([]);
  });

  it('Screen renders children directly with no centered wrapper', () => {
    const child = <RNText>responsive</RNText>;
    let root: any;
    act(() => {
      root = create(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 320, height: 640 },
            insets: { top: 0, right: 0, bottom: 0, left: 0 },
          }}
        >
          <ThemeProvider>
            <Screen>{child}</Screen>
          </ThemeProvider>
        </SafeAreaProvider>,
      );
    });
    const scroll = root.root.findAllByType(ScrollView)[0];
    expect(scroll).toBeTruthy();
    expect(scroll.props.children).toBe(child);
    expect(scroll.props.contentContainerStyle).toEqual({
      flexGrow: 1,
      padding: 16,
    });
    const centered = root.root.findAll(
      (n: any) => {
        const style = StyleSheet.flatten(n.props?.style) as any;
        return style?.alignSelf === 'center' || style?.maxWidth !== undefined;
      },
      { deep: true },
    );
    expect(centered).toHaveLength(0);
  });

  it('Card base style has no maxWidth or flexShrink', () => {
    let root: any;
    act(() => {
      root = create(
        <ThemeProvider>
          <Card>
            <RNText>card</RNText>
          </Card>
        </ThemeProvider>,
      );
    });
    const cardView = root.root.findAll(
      (n: any) => n.type === 'View' || n.type === View,
      { deep: true },
    )[0];
    expect(cardView).toBeTruthy();
    const style = StyleSheet.flatten(cardView.props.style) as any;
    expect(style.maxWidth).toBeUndefined();
    expect(style.flexShrink).toBeUndefined();
    expect(style.backgroundColor).toBeDefined();
  });
});
