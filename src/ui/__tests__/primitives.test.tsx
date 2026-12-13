import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { StyleSheet } from 'react-native';
import { ThemeProvider, useTheme, copy, Text } from '../index';
import { formatMoney } from '../Money';
import { Field } from '../Field';
import { Chip } from '../Chip';
import { AmountField } from '../AmountField';
import { dark, light } from '../theme';

describe('formatMoney', () => {
  it('formats integer paise as whole rupees', () => {
    expect(formatMoney(12345)).toBe('₹123');
    expect(formatMoney(6000)).toBe('₹60');
    expect(formatMoney(0)).toBe('₹0');
  });
});

describe('copy', () => {
  it('exposes exact copy strings', () => {
    expect(copy.appName).toBe('Track Pay');
  });
});

function renderPrimitive(node: React.ReactNode) {
  let root: any;
  act(() => {
    root = create(<ThemeProvider>{node}</ThemeProvider>);
  });
  return root;
}

function findHostInput(root: any, label: string) {
  return root.root.findAll(
    (n: any) =>
      n.props?.accessibilityLabel === label &&
      typeof n.props?.onChangeText === 'function' &&
      n.type?.name === 'TextInput',
    { deep: true },
  )[0];
}

describe('Field icon and placeholder (D4.8)', () => {
  it('renders an icon inside the field, before the TextInput', () => {
    const root = renderPrimitive(
      <Field
        label="To whom"
        value=""
        onChangeText={() => {}}
        icon={<Text>icon-slot</Text>}
      />,
    );

    const row = root.root.findAll(
      (n: any) => {
        const style = StyleSheet.flatten(n.props?.style) as any;
        return style?.flexDirection === 'row' && style?.minHeight === 44;
      },
      { deep: true },
    )[0];
    expect(row).toBeDefined();

    const children = row.findAll(
      (n: any) =>
        n.props?.children === 'icon-slot' ||
        (n.props?.accessibilityLabel === 'To whom' &&
          typeof n.props?.onChangeText === 'function' &&
          n.type?.name === 'TextInput'),
      { deep: true },
    );
    expect(children.length).toBeGreaterThanOrEqual(2);
    expect(children[0].props.children).toBe('icon-slot');
  });

  it('passes the placeholder to the TextInput in the muted colour', () => {
    const root = renderPrimitive(
      <Field
        label="To whom"
        value=""
        onChangeText={() => {}}
        placeholder="Merchant or recipient name"
      />,
    );
    const input = findHostInput(root, 'To whom');
    expect(input.props.placeholder).toBe('Merchant or recipient name');
    expect(input.props.placeholderTextColor).toBe(light.textMuted);
  });
});

describe('Chip icon (D4.8)', () => {
  it('renders an icon before the label', () => {
    const root = renderPrimitive(
      <Chip icon={<Text>chip-icon</Text>}>Food</Chip>,
    );
    expect(JSON.stringify(root.toJSON())).toContain('chip-icon');
    const json = JSON.stringify(root.toJSON());
    expect(json.indexOf('chip-icon')).toBeLessThan(json.indexOf('Food'));
  });
});

describe('AmountField placeholder (D4.8)', () => {
  it('passes its placeholder through to Field', () => {
    const root = renderPrimitive(
      <AmountField value="" onChangeText={() => {}} placeholder="0.00" />,
    );
    const input = findHostInput(root, 'Amount');
    expect(input.props.placeholder).toBe('0.00');
    expect(input.props.placeholderTextColor).toBe(light.textMuted);
  });
});

describe('useTheme', () => {
  it('provides light tokens by default', () => {
    let captured: any;
    function Probe() {
      const { theme, tokens, setTheme } = useTheme();
      captured = { theme, tokens, setTheme };
      return null;
    }
    act(() => {
      create(
        <ThemeProvider>
          <Probe />
        </ThemeProvider>,
      );
    });
    expect(captured.theme).toBe('light');
    expect(captured.tokens.primary).toBe(light.primary);
    act(() => {
      captured.setTheme('dark');
    });
    expect(captured.theme).toBe('dark');
    expect(captured.tokens.canvas).toBe(dark.canvas);
  });
});
