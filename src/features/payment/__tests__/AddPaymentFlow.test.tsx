import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { ScrollView, StyleSheet, ToastAndroid } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../../ui/useTheme';
import { copy } from '../../../ui/copy';
import { light, spacing, typeScale } from '../../../ui/theme';
import { AddPaymentFlow } from '../AddPaymentFlow';

const mockPickerProps: any[] = [];
const mockLoadLendings = jest.fn();
jest.mock('../../../data/lending', () => ({
  loadLendings: () => mockLoadLendings(),
}));
jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  const MockDateTimePicker = (props: any) => {
    mockPickerProps.push(props);
    return null;
  };
  return { __esModule: true, default: MockDateTimePicker };
});

jest.mock('lucide-react-native', () => {
  const React = require('react');
  const { View } = require('react-native');
  const make = (name: string) => (props: Record<string, unknown>) =>
    React.createElement(View, { ...props, testID: `icon-${name}` });
  return {
    X: make('X'),
    Check: make('Check'),
    ArrowUpRight: make('ArrowUpRight'),
    Pencil: make('Pencil'),
    User: make('User'),
    AlignLeft: make('AlignLeft'),
    CalendarDays: make('CalendarDays'),
    Handshake: make('Handshake'),
    Delete: make('Delete'),
    Utensils: make('Utensils'),
    ShoppingBag: make('ShoppingBag'),
    Receipt: make('Receipt'),
    Car: make('Car'),
    ShoppingBasket: make('ShoppingBasket'),
  };
});

beforeEach(() => {
  jest.clearAllMocks();
  mockPickerProps.length = 0;
  mockLoadLendings.mockReset();
  mockLoadLendings.mockResolvedValue([]);
});

function renderFlow(
  overrides: {
    onClose?: jest.Mock;
    onSaved?: jest.Mock;
    onLendingSaved?: jest.Mock;
    initialLending?: boolean;
    initialBorrower?: string;
  } = {},
) {
  const props = {
    onClose: jest.fn(),
    onSaved: jest.fn().mockResolvedValue(undefined),
    onLendingSaved: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  let root: any;
  act(() => {
    root = create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 392, height: 844 },
          insets: { top: 24, right: 0, bottom: 0, left: 0 },
        }}
      >
        <ThemeProvider>
          <AddPaymentFlow {...props} />
        </ThemeProvider>
      </SafeAreaProvider>,
    );
  });
  return { root, props };
}

function textOf(node: any): string {
  if (typeof node === 'string') return node;
  if (!node || typeof node !== 'object') return '';
  if (typeof node.props?.children === 'string') return node.props.children;
  const kids = Array.isArray(node.props?.children)
    ? node.props.children
    : [node.props?.children];
  return kids.map(textOf).join('');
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

function textNodes(root: any, text: string) {
  return root.root.findAll(
    (node: any) =>
      typeof node.type === 'string' &&
      node.type === 'Text' &&
      node.props.children === text,
    { deep: true },
  );
}

function pressButton(root: any, label: string) {
  const button = root.root.findAll(
    (n: any) =>
      n.props?.accessibilityRole === 'button' &&
      n.props?.accessibilityLabel === label &&
      typeof n.props?.onPress === 'function',
    { deep: true },
  )[0];
  expect(button).toBeDefined();
  act(() => {
    button.props.onPress();
  });
}

function pressKey(root: any, label: string) {
  pressButton(root, label);
}

function typeKeys(root: any, keys: string[]) {
  for (const key of keys) {
    if (key === 'backspace') pressKey(root, copy.backspace);
    else pressKey(root, key);
  }
}

function findInput(root: any, label: string) {
  return root.root.findAll(
    (n: any) =>
      n.props?.accessibilityLabel === label &&
      typeof n.props?.onChangeText === 'function' &&
      n.type?.name === 'TextInput',
    { deep: true },
  )[0];
}

function saveButton(root: any) {
  return root.root.findAll(
    (n: any) =>
      n.props?.accessibilityRole === 'button' &&
      n.props?.accessibilityLabel === copy.save,
    { deep: true },
  )[0];
}

function lendingButton(root: any) {
  return root.root.findAll(
    (n: any) => n.props?.testID === 'lending-button',
    { deep: true },
  )[0];
}

function toDetails(root: any, amountKeys: string[] = ['1', '2', '0']) {
  typeKeys(root, amountKeys);
  pressButton(root, copy.add);
}

describe('A 9.6 two-step Add Payment flow', () => {
  it('Step 1 renders header, close, digits, operators and only shows add when valid', () => {
    const { root } = renderFlow();
    const text = allText(root);
    expect(text).toContain(copy.addPayment);

    const close = root.root.findAll(
      (n: any) =>
        n.props?.accessibilityRole === 'button' &&
        n.props?.accessibilityLabel === copy.close &&
        typeof n.props?.onPress === 'function',
      { deep: true },
    )[0];
    expect(close).toBeDefined();

    for (const key of ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '+', '-', 'x', '/']) {
      expect(
        root.root.findAll(
          (n: any) =>
            n.props?.accessibilityRole === 'button' &&
            n.props?.accessibilityLabel === key &&
            typeof n.props?.onPress === 'function',
          { deep: true },
        ).length,
      ).toBeGreaterThan(0);
    }
    expect(
      root.root.findAll(
        (n: any) => n.props?.accessibilityLabel === copy.backspace,
        { deep: true },
      ).length,
    ).toBeGreaterThan(0);
    expect(
      root.root.findAll(
        (n: any) =>
          n.props?.accessibilityLabel === copy.add &&
          typeof n.props?.onPress === 'function',
        { deep: true },
      ),
    ).toHaveLength(0);
  });

  it('entering digits shows the formatted amount and reveals add', () => {
    const { root } = renderFlow();
    typeKeys(root, ['1', '0', '0']);
    expect(allText(root)).toContain('₹100.00');
    expect(
      root.root.findAll(
        (n: any) =>
          n.props?.accessibilityLabel === copy.add &&
          typeof n.props?.onPress === 'function',
        { deep: true },
      ).length,
    ).toBeGreaterThan(0);
  });

  it('renders the amount as plain centered large text with no pod, keeping the add pill', () => {
    const { root } = renderFlow();
    typeKeys(root, ['1', '0', '0']);

    const container = root.root.findAll(
      (n: any) => n.props?.testID === 'amount-display-card',
      { deep: true },
    )[0];
    expect(container).toBeDefined();
    const containerStyle = StyleSheet.flatten(container.props.style) as any;
    expect(containerStyle.borderWidth).toBeUndefined();
    expect(containerStyle.backgroundColor).toBeUndefined();
    expect(containerStyle.backgroundColor).not.toBe(light.card);
    expect(containerStyle.borderRadius).toBeUndefined();
    expect(containerStyle.width).toBe('100%');
    expect(containerStyle.flex).toBe(1);
    expect(containerStyle.alignItems).toBe('center');
    expect(containerStyle.justifyContent).toBe('center');

    const amountText = root.root.findAll(
      (n: any) => n.type === 'Text' && n.props?.children === '₹100.00',
      { deep: true },
    )[0];
    expect(amountText).toBeDefined();
    const amountStyle = StyleSheet.flatten(amountText.props.style) as any;
    expect(amountStyle.textAlign).toBe('center');
    expect(amountStyle.alignSelf).toBe('center');
    expect(amountStyle.fontSize).toBe(typeScale.displayXl.fontSize);
    expect(amountStyle.lineHeight).toBe(typeScale.displayXl.lineHeight);
    expect(amountStyle.fontSize).toBeGreaterThan(typeScale.displayLg.fontSize);
    expect(amountStyle.fontFamily).toBe(light.fontNumeric);
    expect(amountStyle.color).toBe(light.text);

    const keypadBackspace = root.root.findAll(
      (n: any) =>
        n.props?.accessibilityLabel === copy.backspace &&
        typeof n.props?.onPress === 'function',
      { deep: true },
    );
    expect(keypadBackspace.length).toBeGreaterThan(0);

    const add = root.root.findAll(
      (n: any) =>
        n.props?.accessibilityLabel === copy.add &&
        typeof n.props?.onPress === 'function',
      { deep: true },
    )[0];
    expect(add).toBeDefined();
    expect(typeof add.props.onPress).toBe('function');
  });

  it('centers the expression and result pill while keeping result-pill acceptance', () => {
    const { root } = renderFlow();
    typeKeys(root, ['2', '0', 'x', '1', '0']);

    const expression = root.root.findAll(
      (n: any) => n.type === 'Text' && n.props?.children === '₹20.00 x 10',
      { deep: true },
    )[0];
    expect(expression).toBeDefined();
    const expressionStyle = StyleSheet.flatten(expression.props.style) as any;
    expect(expressionStyle.textAlign).toBe('center');
    expect(expressionStyle.alignSelf).toBe('center');

    const result = root.root.findAll(
      (n: any) => n.props?.testID === 'amount-result',
      { deep: true },
    )[0];
    expect(result).toBeDefined();
    const resultStyle = StyleSheet.flatten(result.props.style) as any;
    expect(resultStyle.alignSelf).toBe('center');
    expect(result.props.accessibilityLabel).toBe(copy.acceptResult('₹200.00'));
    expect(typeof result.props.onPress).toBe('function');

    pressButton(root, copy.acceptResult('₹200.00'));
    expect(allText(root)).not.toContain('₹20.00 x 10');
    expect(allText(root)).toContain('₹200.00');
  });

  it('20 x 10 shows expression and result; tapping the result pill accepts ₹200 and add advances', () => {
    const { root } = renderFlow();
    typeKeys(root, ['2', '0', 'x', '1', '0']);
    expect(allText(root)).toContain('₹20.00 x 10');
    expect(allText(root)).toContain('= ₹200.00');
    // Result is not accepted yet: add stays hidden until the result pill is tapped.
    expect(
      root.root.findAll(
        (n: any) =>
          n.props?.accessibilityLabel === copy.add &&
          typeof n.props?.onPress === 'function',
        { deep: true },
      ),
    ).toHaveLength(0);

    pressButton(root, copy.acceptResult('₹200.00'));
    expect(allText(root)).not.toContain('₹20.00 x 10');
    expect(allText(root)).toContain('₹200.00');
    expect(
      root.root.findAll(
        (n: any) =>
          n.props?.accessibilityLabel === copy.add &&
          typeof n.props?.onPress === 'function',
        { deep: true },
      ).length,
    ).toBeGreaterThan(0);
    pressButton(root, copy.add);
    expect(allText(root)).toContain('₹200.00');
    expect(allText(root)).toContain(copy.received);
    expect(allText(root)).toContain(copy.spend);
  });

  it('20 x 1000 = 20000 works on the keypad', () => {
    const { root } = renderFlow();
    typeKeys(root, ['2', '0', 'x', '1', '0', '0', '0']);
    expect(allText(root)).toContain('₹20.00 x 1000');
    expect(allText(root)).toContain('= ₹20000.00');
  });

  it('pressing an operator after a result chains instead of accepting the result', () => {
    const { root } = renderFlow();
    typeKeys(root, ['2', '0', 'x', '1', '0']);
    pressKey(root, 'x');
    expect(allText(root)).toContain('₹200.00 x');
    expect(allText(root)).not.toContain('= ₹200.00');
  });

  it('backspace edits the current entry', () => {
    const { root } = renderFlow();
    typeKeys(root, ['1', '2', '3', 'backspace']);
    expect(allText(root)).toContain('₹12.00');
  });

  it('Step 2 renders all details controls', () => {
    const { root } = renderFlow();
    toDetails(root);
    const text = allText(root);
    expect(text).toContain(copy.addPayment);
    expect(text).toContain('₹120.00');
    expect(text).toContain(copy.received);
    expect(text).toContain(copy.spend);
    expect(text).toContain(copy.toWhom);
    expect(text).toContain(copy.whatFor);
    expect(text).toContain(copy.lendingButton);
    expect(text).toContain(copy.category);
    for (const category of ['Food', 'Travel', 'Groceries', 'Bills']) {
      expect(textNodes(root, category)).toHaveLength(1);
    }
    expect(text).not.toContain('Shopping');
    expect(text).toContain(copy.date);
    expect(text).toContain(copy.now);
    expect(text).toContain(copy.cancel);
    expect(text).toContain(copy.save);
    expect(text).toContain(copy.addAnother);

    expect(
      root.root.findAll(
        (n: any) =>
          n.props?.accessibilityLabel === copy.editAmount &&
          typeof n.props?.onPress === 'function',
        { deep: true },
      ).length,
    ).toBeGreaterThan(0);
    expect(findInput(root, copy.toWhom).props.placeholder).toBe('Swiggy, Rohan, Uber...');
    expect(findInput(root, copy.whatFor).props.placeholder).toBe('Lunch, cab, split...');
  });

  it('adds the current note text as duplicate custom chips for this entry only', async () => {
    const { root, props } = renderFlow();
    toDetails(root, ['1', '0']);
    act(() => {
      findInput(root, copy.whatFor).props.onChangeText('Lunch');
    });
    pressButton(root, copy.addCategory);
    expect(textNodes(root, 'Lunch')).toHaveLength(1);
    pressButton(root, copy.addCategory);
    expect(textNodes(root, 'Lunch')).toHaveLength(2);
    // Fixed chips are still there, and old categories are gone.
    for (const category of ['Food', 'Travel', 'Groceries', 'Bills']) {
      expect(textNodes(root, category)).toHaveLength(1);
    }
    expect(textNodes(root, 'Other')).toHaveLength(0);

    await act(async () => {
      pressButton(root, copy.addAnother);
    });
    expect(props.onSaved).toHaveBeenCalledTimes(1);
    toDetails(root, ['2', '0']);
    expect(textNodes(root, 'Lunch')).toHaveLength(0);
    expect(findInput(root, copy.whatFor).props.value).toBe('');
  });

  it('preserves the chosen date and time when editing the amount and returning', () => {
    const { root } = renderFlow();
    toDetails(root, ['1', '0']);
    const dateField = root.root.findAll(
      (n: any) =>
        typeof n.props?.accessibilityLabel === 'string' &&
        n.props.accessibilityLabel.startsWith(`${copy.date}:`) &&
        typeof n.props?.onPress === 'function',
      { deep: true },
    )[0];
    act(() => {
      dateField.props.onPress();
    });
    const datePicker = mockPickerProps.find((p) => p.mode === 'date');
    act(() => {
      datePicker.onChange({ type: 'set' }, new Date(2026, 0, 15, 9, 0));
    });
    const timePicker = mockPickerProps.find((p) => p.mode === 'time');
    act(() => {
      timePicker.onChange({ type: 'set' }, new Date(2026, 0, 15, 14, 30));
    });
    expect(allText(root)).toContain('2026-01-15 14:30');

    pressButton(root, copy.editAmount);
    pressButton(root, copy.add);
    expect(allText(root)).toContain('2026-01-15 14:30');
  });

  it('X discards immediately from Step 1 and Step 2 without saving', () => {
    const { root, props } = renderFlow();
    pressButton(root, copy.close);
    expect(props.onClose).toHaveBeenCalledTimes(1);
    expect(props.onSaved).not.toHaveBeenCalled();
    expect(props.onLendingSaved).not.toHaveBeenCalled();

    toDetails(root, ['5', '0']);
    pressButton(root, copy.close);
    expect(props.onClose).toHaveBeenCalledTimes(2);
    expect(props.onSaved).not.toHaveBeenCalled();
    expect(props.onLendingSaved).not.toHaveBeenCalled();
  });

  it('edit amount returns to Step 1 with the current amount preserved', () => {
    const { root } = renderFlow();
    toDetails(root, ['1', '0', '0']);
    pressButton(root, copy.editAmount);
    expect(allText(root)).toContain('₹100.00');
    const add = root.root.findAll(
      (n: any) =>
        n.props?.accessibilityLabel === copy.add &&
        typeof n.props?.onPress === 'function',
      { deep: true },
    )[0];
    expect(add).toBeDefined();
    pressButton(root, copy.add);
    expect(allText(root)).toContain(copy.toWhom);
  });

  it('save passes Spend by default and closes', async () => {
    const { root, props } = renderFlow();
    toDetails(root, ['1', '2', '0']);
    act(() => {
      findInput(root, copy.toWhom).props.onChangeText('Swiggy');
    });
    act(() => {
      findInput(root, copy.whatFor).props.onChangeText('Lunch');
    });
    await act(async () => {
      saveButton(root).props.onPress();
    });
    expect(props.onSaved).toHaveBeenCalledTimes(1);
    expect(props.onSaved.mock.calls[0][0]).toMatchObject({
      amountPaise: 12000,
      payeeName: 'Swiggy',
      label: 'Lunch',
      direction: 'spend',
      source: 'manual',
      reviewed: true,
    });
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('switching to Received saves direction received', async () => {
    const { root, props } = renderFlow();
    toDetails(root, ['5', '0']);
    pressButton(root, copy.received);
    await act(async () => {
      saveButton(root).props.onPress();
    });
    expect(props.onSaved).toHaveBeenCalledTimes(1);
    expect(props.onSaved.mock.calls[0][0].direction).toBe('received');
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('pressing lending uses the lending path and switches the label to Borrower', async () => {
    const { root, props } = renderFlow();
    toDetails(root, ['5', '0']);
    expect(lendingButton(root).props.accessibilityState).toEqual({ selected: false });
    pressButton(root, copy.lendingButton);
    expect(findInput(root, copy.borrower)).toBeDefined();
    act(() => {
      findInput(root, copy.borrower).props.onChangeText('Asha');
    });
    await act(async () => {
      saveButton(root).props.onPress();
    });
    expect(props.onLendingSaved).toHaveBeenCalledTimes(1);
    expect(props.onLendingSaved.mock.calls[0][0]).toMatchObject({
      borrowerName: 'Asha',
      amountPaise: 5000,
    });
    expect(props.onSaved).not.toHaveBeenCalled();
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('initialLending starts Step 2 with Borrower label and the lending toggle selected, saving a lending payload', async () => {
    const { root, props } = renderFlow({ initialLending: true });
    toDetails(root, ['5', '0']);
    expect(findInput(root, copy.borrower)).toBeDefined();
    expect(findInput(root, copy.toWhom)).toBeUndefined();
    expect(lendingButton(root).props.accessibilityState).toEqual({ selected: true });
    act(() => {
      findInput(root, copy.borrower).props.onChangeText('Asha');
    });
    await act(async () => {
      saveButton(root).props.onPress();
    });
    expect(props.onLendingSaved).toHaveBeenCalledTimes(1);
    expect(props.onLendingSaved.mock.calls[0][0]).toMatchObject({
      borrowerName: 'Asha',
      amountPaise: 5000,
    });
    expect(props.onSaved).not.toHaveBeenCalled();
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('with default props lending stays OFF and Spend is the default', async () => {
    const { root, props } = renderFlow();
    toDetails(root, ['1', '0', '0']);
    expect(lendingButton(root).props.accessibilityState).toEqual({ selected: false });
    expect(findInput(root, copy.toWhom)).toBeDefined();
    expect(findInput(root, copy.borrower)).toBeUndefined();
    await act(async () => {
      saveButton(root).props.onPress();
    });
    expect(props.onSaved).toHaveBeenCalledTimes(1);
    expect(props.onSaved.mock.calls[0][0].direction).toBe('spend');
    expect(props.onLendingSaved).not.toHaveBeenCalled();
  });

  it('Add another preserves initialLending on reset', async () => {
    const { root, props } = renderFlow({ initialLending: true });
    toDetails(root, ['5', '0']);
    expect(findInput(root, copy.borrower)).toBeDefined();
    act(() => {
      findInput(root, copy.borrower).props.onChangeText('Asha');
    });
    await act(async () => {
      pressButton(root, copy.addAnother);
    });
    expect(props.onLendingSaved).toHaveBeenCalledTimes(1);
    expect(props.onClose).not.toHaveBeenCalled();
    expect(allText(root)).toContain('₹0.00');

    toDetails(root, ['2', '0']);
    expect(findInput(root, copy.borrower)).toBeDefined();
    expect(findInput(root, copy.toWhom)).toBeUndefined();
    expect(lendingButton(root).props.accessibilityState).toEqual({ selected: true });
  });

  it('shows Add lending on the amount screen only when initialLending is set', () => {
    const lending = renderFlow({ initialLending: true }).root;
    expect(allText(lending)).toContain(copy.lending.add);
    expect(allText(lending)).not.toContain(copy.addPayment);

    const normal = renderFlow().root;
    expect(allText(normal)).toContain(copy.addPayment);
    expect(allText(normal)).not.toContain(copy.lending.add);
  });

  it('locked lending mode toasts instead of changing direction, lending toggle or category chips', () => {
    const showSpy = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => {});
    try {
      const { root, props } = renderFlow({ initialLending: true });
      toDetails(root, ['5', '0']);

      const direction = (value: 'received' | 'spend') =>
        root.root.findAll(
          (n: any) => n.props?.testID === `direction-${value}`,
          { deep: true },
        )[0];

      expect(direction('spend').props.accessibilityState).toEqual({ selected: true });
      pressButton(root, copy.received);
      expect(showSpy).toHaveBeenCalledWith(copy.lending.modeLocked, ToastAndroid.SHORT);
      expect(direction('spend').props.accessibilityState).toEqual({ selected: true });
      expect(direction('received').props.accessibilityState).toEqual({ selected: false });

      pressButton(root, copy.lendingButton);
      expect(showSpy).toHaveBeenLastCalledWith(copy.lending.modeLocked, ToastAndroid.SHORT);
      expect(lendingButton(root).props.accessibilityState).toEqual({ selected: true });
      expect(findInput(root, copy.borrower)).toBeDefined();
      expect(props.onLendingSaved).not.toHaveBeenCalled();

      const chip = root.root.findAll(
        (n: any) =>
          n.props?.accessibilityRole === 'button' &&
          typeof n.props?.onPress === 'function' &&
          textOf(n) === 'Food',
        { deep: true },
      )[0];
      expect(chip).toBeDefined();
      const beforeCalls = showSpy.mock.calls.length;
      act(() => {
        chip.props.onPress();
      });
      expect(showSpy.mock.calls.length).toBe(beforeCalls + 1);
      expect(showSpy).toHaveBeenLastCalledWith(copy.lending.modeLocked, ToastAndroid.SHORT);
      expect(lendingButton(root).props.accessibilityState).toEqual({ selected: true });
      expect(findInput(root, copy.borrower)).toBeDefined();
    } finally {
      showSpy.mockRestore();
    }
  });

  it('lending mode requires a non-empty borrower and blocks Save and Add another with an inline error', async () => {
    const { root, props } = renderFlow({ initialLending: true });
    toDetails(root, ['5', '0']);

    expect(allText(root)).toContain(copy.lending.borrowerRequired);
    expect(saveButton(root).props.onPress).toBeUndefined();
    expect(
      root.root.findAll(
        (n: any) =>
          n.props?.accessibilityLabel === copy.addAnother &&
          n.props?.accessibilityRole === 'button',
        { deep: true },
      )[0].props.onPress,
    ).toBeUndefined();

    act(() => {
      findInput(root, copy.borrower).props.onChangeText('   ');
    });
    expect(allText(root)).toContain(copy.lending.borrowerRequired);
    expect(saveButton(root).props.onPress).toBeUndefined();

    act(() => {
      findInput(root, copy.borrower).props.onChangeText('Asha');
    });
    expect(allText(root)).not.toContain(copy.lending.borrowerRequired);
    await act(async () => {
      saveButton(root).props.onPress();
    });
    expect(props.onLendingSaved).toHaveBeenCalledWith({
      borrowerName: 'Asha',
      amountPaise: 5000,
      lentAt: expect.any(Number),
      note: null,
    });
    expect(props.onSaved).not.toHaveBeenCalled();
  });

  it('non-lending mode still allows an empty payee and saves Unknown', async () => {
    const { root, props } = renderFlow();
    toDetails(root, ['5', '0']);
    expect(allText(root)).not.toContain(copy.lending.borrowerRequired);
    await act(async () => {
      saveButton(root).props.onPress();
    });
    expect(props.onSaved).toHaveBeenCalledWith(
      expect.objectContaining({ payeeName: 'Unknown', amountPaise: 5000 }),
    );
  });

  it('shows past-borrower name-only chips inside a horizontal ScrollView and tapping fills Borrower', async () => {
    mockLoadLendings.mockResolvedValue([
      {
        id: 'l1',
        borrowerName: 'Rohan Mehta',
        amountPaise: 300000,
        repaidPaise: 100000,
        lentAt: 1000,
        note: null,
        createdAt: 1000,
        updatedAt: 1000,
        repayments: [],
      },
      {
        id: 'l2',
        borrowerName: 'Asha',
        amountPaise: 100000,
        repaidPaise: 0,
        lentAt: 2000,
        note: null,
        createdAt: 2000,
        updatedAt: 2000,
        repayments: [],
      },
    ]);
    const { root, props } = renderFlow({ initialLending: true });
    await act(async () => {
      await Promise.resolve();
    });
    toDetails(root, ['5', '0']);

    const text = allText(root);
    expect(text).toContain('Asha');
    expect(text).toContain('Rohan Mehta');
    expect(text).not.toContain(copy.lending.pending);
    expect(text.indexOf('Asha')).toBeLessThan(text.indexOf('Rohan Mehta'));

    const scroller = root.root
      .findAllByType(ScrollView)
      .find((node: any) => node.props?.horizontal === true);
    expect(scroller).toBeDefined();
    expect(scroller!.props.showsHorizontalScrollIndicator).toBe(false);
    expect(scroller!.props.contentContainerStyle).toEqual({
      gap: spacing.sm,
      paddingVertical: spacing.xs,
    });
    expect(
      scroller!.findAll(
        (node: any) =>
          typeof node.props?.testID === 'string' &&
          node.props.testID.startsWith('past-borrower-') &&
          typeof node.props?.onPress === 'function',
        { deep: true },
      ).length,
    ).toBeGreaterThanOrEqual(2);

    const first = root.root.findAll(
      (n: any) =>
        n.props?.testID === 'past-borrower-0' &&
        typeof n.props?.onPress === 'function',
      { deep: true },
    )[0];
    const second = root.root.findAll(
      (n: any) =>
        n.props?.testID === 'past-borrower-1' &&
        typeof n.props?.onPress === 'function',
      { deep: true },
    )[0];
    expect(first).toBeDefined();
    expect(second).toBeDefined();
    expect(textOf(first)).toBe('Asha');
    expect(first.props.accessibilityLabel).toBe('Asha');
    expect(textOf(second)).toBe('Rohan Mehta');
    expect(second.props.accessibilityLabel).toBe('Rohan Mehta');

    act(() => {
      first.props.onPress();
    });
    expect(findInput(root, copy.borrower).props.value).toBe('Asha');

    await act(async () => {
      saveButton(root).props.onPress();
    });
    expect(props.onLendingSaved).toHaveBeenCalledWith(
      expect.objectContaining({
        borrowerName: 'Asha',
        amountPaise: 5000,
      }),
    );
  });

  it('initialBorrower prefills and locks Borrower, hides past borrowers and survives Add another', async () => {
    mockLoadLendings.mockResolvedValue([
      {
        id: 'l1',
        borrowerName: 'Other Person',
        amountPaise: 100000,
        repaidPaise: 0,
        lentAt: 1000,
        note: null,
        createdAt: 1000,
        updatedAt: 1000,
        repayments: [],
      },
    ]);
    const { root, props } = renderFlow({
      initialLending: true,
      initialBorrower: 'Rohan Mehta',
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(allText(root)).toContain(copy.lending.add);
    toDetails(root, ['5', '0']);

    const borrower = findInput(root, copy.borrower);
    expect(borrower.props.value).toBe('Rohan Mehta');
    expect(borrower.props.editable).toBe(false);
    expect(
      root.root.findAll(
        (n: any) =>
          typeof n.props?.testID === 'string' &&
          n.props.testID.startsWith('past-borrower-'),
        { deep: true },
      ),
    ).toHaveLength(0);

    await act(async () => {
      saveButton(root).props.onPress();
    });
    expect(props.onLendingSaved).toHaveBeenCalledWith(
      expect.objectContaining({ borrowerName: 'Rohan Mehta', amountPaise: 5000 }),
    );

    const second = renderFlow({
      initialLending: true,
      initialBorrower: 'Rohan Mehta',
    });
    await act(async () => {
      await Promise.resolve();
    });
    toDetails(second.root, ['5', '0']);
    await act(async () => {
      pressButton(second.root, copy.addAnother);
    });
    toDetails(second.root, ['2', '0']);
    expect(findInput(second.root, copy.borrower).props.value).toBe('Rohan Mehta');
    expect(findInput(second.root, copy.borrower).props.editable).toBe(false);
  });

  it('+ Add another saves the current payment and resets to Step 1 without closing', async () => {
    const { root, props } = renderFlow();
    toDetails(root, ['1', '0']);
    pressButton(root, copy.received);
    await act(async () => {
      pressButton(root, copy.addAnother);
    });
    expect(props.onSaved).toHaveBeenCalledTimes(1);
    expect(props.onSaved.mock.calls[0][0]).toMatchObject({
      amountPaise: 1000,
      direction: 'received',
    });
    expect(props.onClose).not.toHaveBeenCalled();
    expect(allText(root)).toContain('₹0.00');
    expect(allText(root)).not.toContain(copy.toWhom);

    // New entry starts fresh with Spend default.
    toDetails(root, ['2', '0']);
    await act(async () => {
      saveButton(root).props.onPress();
    });
    expect(props.onSaved).toHaveBeenCalledTimes(2);
    expect(props.onSaved.mock.calls[1][0]).toMatchObject({
      amountPaise: 2000,
      direction: 'spend',
    });
  });

  it('does not save when the date is invalid', async () => {
    const { root, props } = renderFlow();
    toDetails(root, ['1', '0']);
    const dateField = root.root.findAll(
      (n: any) =>
        typeof n.props?.accessibilityLabel === 'string' &&
        n.props.accessibilityLabel.startsWith(`${copy.date}:`) &&
        typeof n.props?.onPress === 'function',
      { deep: true },
    )[0];
    expect(dateField).toBeDefined();
    act(() => {
      dateField.props.onPress();
    });
    const datePicker = mockPickerProps.find((p) => p.mode === 'date');
    expect(datePicker).toBeDefined();
    act(() => {
      datePicker.onChange({ type: 'set' }, new Date(2099, 0, 15, 9, 0));
    });
    const timePicker = mockPickerProps.find((p) => p.mode === 'time');
    expect(timePicker).toBeDefined();
    act(() => {
      timePicker.onChange({ type: 'set' }, new Date(2099, 0, 15, 14, 30));
    });
    expect(allText(root)).toContain('Choose today or an earlier date');
    expect(saveButton(root).props.onPress).toBeUndefined();
    await act(async () => {
      if (typeof saveButton(root).props.onPress === 'function') {
        saveButton(root).props.onPress();
      }
    });
    expect(props.onSaved).not.toHaveBeenCalled();
  });
});
