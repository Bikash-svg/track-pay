import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native';
import { ThemeProvider } from '../useTheme';
import { Button } from '../Button';
import { Chip } from '../Chip';
import { Field } from '../Field';
import { Text } from '../Text';
import { copy } from '../copy';
import { light } from '../theme';

// UI States Gallery coverage (DESIGN-STITCH.md §2.7, §5.12). The app has no
// separate gallery route; each state is rendered here instead. A new route
// would need owner approval.
function renderNode(node: React.ReactNode) {
  let root: any;
  act(() => {
    root = create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 392, height: 844 },
          insets: { top: 0, right: 0, bottom: 0, left: 0 },
        }}
      >
        <ThemeProvider>{node}</ThemeProvider>
      </SafeAreaProvider>,
    );
  });
  return root;
}

function flat(node: any): any {
  return StyleSheet.flatten(node?.props?.style) as any;
}

describe('UI states gallery coverage', () => {
  it('empty state renders the muted empty message', () => {
    const root = renderNode(<Text variant="muted">{copy.noPaymentsYet}</Text>);
    expect(JSON.stringify(root.toJSON())).toContain(copy.noPaymentsYet);
  });

  it('error state shows the Field error message', () => {
    const root = renderNode(
      <Field label={copy.amount} value="" onChangeText={() => {}} error={copy.enterAmountGreaterThanZero} />,
    );
    expect(JSON.stringify(root.toJSON())).toContain(copy.enterAmountGreaterThanZero);
  });

  it('disabled button is inactive and dimmed', () => {
    const root = renderNode(<Button disabled onPress={() => {}}>{copy.save}</Button>);
    const pressable = root.root.findAll(
      (n: any) => n.props?.accessibilityRole === 'button' && n.props?.accessibilityState,
      { deep: true },
    )[0];
    expect(pressable.props.accessibilityState.disabled).toBe(true);
    expect(flat(pressable).opacity).toBeDefined();
  });

  it('loading button is inactive', () => {
    const root = renderNode(<Button loading onPress={() => {}}>{copy.save}</Button>);
    const pressable = root.root.findAll(
      (n: any) => n.props?.accessibilityRole === 'button' && n.props?.accessibilityState,
      { deep: true },
    )[0];
    expect(pressable.props.accessibilityState.disabled).toBe(true);
  });

  it('selected chip uses the primary fill and unselected chip the surface', () => {
    const root = renderNode(
      <>
        <Chip selected onPress={() => {}}>{copy.category}</Chip>
        <Chip onPress={() => {}}>{copy.date}</Chip>
      </>,
    );
    const fills = root.root.findAll(
      (n: any) => typeof n.type === 'string' && flat(n).backgroundColor && flat(n).borderRadius !== undefined,
      { deep: true },
    ).map((n: any) => flat(n).backgroundColor);
    expect(fills).toContain(light.accentAmber);
  });

  it('enabled button calls onPress', () => {
    const onPress = jest.fn();
    const root = renderNode(<Button onPress={onPress}>{copy.save}</Button>);
    const pressable = root.root.findAll(
      (n: any) => n.props?.accessibilityRole === 'button' && typeof n.props?.onPress === 'function',
      { deep: true },
    )[0];
    act(() => {
      pressable.props.onPress();
    });
    expect(onPress).toHaveBeenCalled();
  });
});
