import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native';
import { ThemeProvider } from '../useTheme';
import { PaymentFormDialog } from '../PaymentFormDialog';
import { copy } from '../copy';
import { light } from '../theme';
import { borderWidth, radii, typeScale } from '../theme';
import { CATEGORIES } from '../../domain/paymentForm';
import type { Payment } from '../../data/payments';

// lucide icons are vector components; in tests we only need to know which
// icon rendered and where, so each becomes a plain View with a testID.
// A 7.3c: record the native picker props so a test can drive the two-step
// Android date → time flow. Named with a `mock` prefix so the jest factory may
// reference it.
const mockPickerProps: any[] = [];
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
    Info: make('Info'),
    User: make('User'),
    AlignLeft: make('AlignLeft'),
    X: make('X'),
    CalendarDays: make('CalendarDays'),
    Utensils: make('Utensils'),
    ShoppingBag: make('ShoppingBag'),
    ReceiptText: make('ReceiptText'),
    Car: make('Car'),
    Shapes: make('Shapes'),
    HandCoins: make('HandCoins'),
    Receipt: make('Receipt'),
    ShoppingBasket: make('ShoppingBasket'),
    Handshake: make('Handshake'),
    Check: make('Check'),
    ArrowUpRight: make('ArrowUpRight'),
  };
});

function makePayment(overrides: Partial<Payment> = {}): Payment {
  return {
    id: 'p-1',
    amountPaise: 12000,
    payeeName: 'Alice',
    payeeVpa: null,
    label: null,
    category: 'Food',
    status: 'success',
    source: 'receipt',
    reviewed: true,
    createdAt: new Date(2026, 9, 5, 10, 0).getTime(),
    paidAt: new Date(2026, 9, 5, 11, 0).getTime(),
    upiRef: 'UPI-ORIGINAL',
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockPickerProps.length = 0;
});

function renderForm(node: React.ReactNode) {
  let root: any;
  act(() => {
    root = create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 392, height: 844 },
          insets: { top: 24, right: 0, bottom: 0, left: 0 },
        }}
      >
        <ThemeProvider>{node}</ThemeProvider>
      </SafeAreaProvider>,
    );
  });
  return root;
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

function textNodes(root: any, text: string) {
  return root.root.findAll(
    (node: any) =>
      typeof node.type === 'string' &&
      node.type === 'Text' &&
      node.props.children === text,
    { deep: true },
  );
}

function pressChip(root: any, label: string) {
  const chip = root.root.findAll(
    (node: any) =>
      node.props?.accessibilityRole === 'button' &&
      typeof node.props?.onPress === 'function' &&
      textOf(node) === label,
    { deep: true },
  )[0];
  expect(chip).toBeDefined();
  act(() => {
    chip.props.onPress();
  });
}

describe('9.2c PaymentFormDialog layout', () => {
  it('does not render its own Add Payment title', () => {
    const root = renderForm(
      <PaymentFormDialog mode="add" onSaved={() => {}} onCancel={() => {}} />,
    );
    expect(JSON.stringify(root.toJSON())).not.toContain('Add Payment');
  });

  it('does not render its own Edit Payment title', () => {
    const root = renderForm(
      <PaymentFormDialog
        mode="edit"
        initial={makePayment()}
        onSaved={() => {}}
        onCancel={() => {}}
      />,
    );
    expect(JSON.stringify(root.toJSON())).not.toContain('Edit Payment');
  });

  it('wraps all six category chips instead of one space-between row', () => {
    const root = renderForm(
      <PaymentFormDialog mode="add" onSaved={() => {}} onCancel={() => {}} />,
    );

    for (const category of CATEGORIES) {
      expect(textNodes(root, category)).toHaveLength(1);
    }

    const wrapRow = root.root.findAll(
      (node: any) => {
        const style = StyleSheet.flatten(node.props?.style) as any;
        return (
          style?.flexDirection === 'row' &&
          style?.flexWrap === 'wrap' &&
          style?.gap === 8
        );
      },
      { deep: true },
    );
    expect(wrapRow.length).toBeGreaterThan(0);
  });

  it('keeps only the Field label above the payee input', () => {
    const root = renderForm(
      <PaymentFormDialog mode="add" onSaved={() => {}} onCancel={() => {}} />,
    );
    expect(textNodes(root, copy.toWhom)).toHaveLength(1);
  });

  it('does not show the duplicate To whom line in Lending mode', () => {
    const root = renderForm(
      <PaymentFormDialog mode="add" onSaved={() => {}} onCancel={() => {}} />,
    );
    pressChip(root, 'Lending');
    expect(textNodes(root, copy.toWhom)).toHaveLength(0);
    expect(textNodes(root, copy.borrower)).toHaveLength(1);
  });
});

function findHostInput(root: any, label: string) {
  return root.root.findAll(
    (n: any) =>
      n.props?.accessibilityLabel === label &&
      typeof n.props?.onChangeText === 'function' &&
      n.type?.name === 'TextInput',
    { deep: true },
  )[0];
}

function hasIcon(root: any, name: string) {
  return (
    root.root.findAll((n: any) => n.props?.testID === `icon-${name}`, {
      deep: true,
    }).length > 0
  );
}

describe('D4.8 designed payment form', () => {
  it('renders the amount as a large ₹ well', () => {
    const root = renderForm(
      <PaymentFormDialog mode="add" onSaved={() => {}} onCancel={() => {}} />,
    );

    expect(textNodes(root, '₹').length).toBeGreaterThanOrEqual(1);

    const input = findHostInput(root, copy.amount);
    expect(input).toBeDefined();
    expect(input.props.keyboardType).toBe('decimal-pad');
    const style = StyleSheet.flatten(input.props.style) as any;
    expect(style.fontSize).toBeGreaterThanOrEqual(32);
    expect(style.fontFamily).toBe('JetBrainsMono_600SemiBold');
  });

  it('shows the hint with an Info icon under the amount', () => {
    const root = renderForm(
      <PaymentFormDialog mode="add" onSaved={() => {}} onCancel={() => {}} />,
    );
    expect(textNodes(root, copy.useAtMostTwoDecimals)).toHaveLength(1);
    expect(hasIcon(root, 'Info')).toBe(true);
  });

  it('puts a User icon and the payee placeholder in the To whom field', () => {
    const root = renderForm(
      <PaymentFormDialog mode="add" onSaved={() => {}} onCancel={() => {}} />,
    );
    const input = findHostInput(root, copy.toWhom);
    expect(input).toBeDefined();
    expect(input.props.placeholder).toBe(copy.payeePlaceholder);
    expect(hasIcon(root, 'User')).toBe(true);
  });

  it('puts an icon and the note placeholder in the What was this for field', () => {
    const root = renderForm(
      <PaymentFormDialog mode="add" onSaved={() => {}} onCancel={() => {}} />,
    );
    const input = findHostInput(root, copy.whatWasThisFor);
    expect(input).toBeDefined();
    expect(input.props.placeholder).toBe(copy.notePlaceholder);
    expect(hasIcon(root, 'AlignLeft')).toBe(true);
  });

  it('renders an icon in every category chip', () => {
    const root = renderForm(
      <PaymentFormDialog mode="add" onSaved={() => {}} onCancel={() => {}} />,
    );
    for (const icon of [
      'Utensils',
      'ShoppingBag',
      'Receipt',
      'Car',
      'ShoppingBasket',
      'Handshake',
    ]) {
      expect(hasIcon(root, icon)).toBe(true);
    }
  });

  it('puts a CalendarDays icon in the date field and a Now button that sets the current date', () => {
    const root = renderForm(
      <PaymentFormDialog mode="add" onSaved={() => {}} onCancel={() => {}} />,
    );
    expect(hasIcon(root, 'CalendarDays')).toBe(true);

    const nowButton = root.root.findAll(
      (n: any) =>
        n.props?.accessibilityLabel === copy.now &&
        typeof n.props?.onPress === 'function',
      { deep: true },
    )[0];
    expect(nowButton).toBeDefined();

    jest.useFakeTimers();
    try {
      jest.setSystemTime(new Date(2026, 11, 12, 9, 30));
      act(() => {
        nowButton.props.onPress();
      });
    } finally {
      jest.useRealTimers();
    }

    expect(textNodes(root, '2026-12-12 09:30')).toHaveLength(1);
  });

  it('keeps amount validation on save', () => {
    const root = renderForm(
      <PaymentFormDialog mode="add" onSaved={() => {}} onCancel={() => {}} />,
    );

    const saveButton = () =>
      root.root.findAll(
        (n: any) =>
          n.props?.accessibilityLabel === copy.save &&
          n.props?.accessibilityRole === 'button',
        { deep: true },
      )[0];

    // Empty amount: Save is inert.
    expect(saveButton().props.onPress).toBeUndefined();

    act(() => {
      findHostInput(root, copy.amount).props.onChangeText('120.00');
    });
    act(() => {
      findHostInput(root, copy.toWhom).props.onChangeText('Bob');
    });

    expect(typeof saveButton().props.onPress).toBe('function');
  });
});

describe('PaymentFormDialog edit mode', () => {
  it('preserves source, paidAt and upiRef when saving an existing receipt payment', async () => {
    const onSaved = jest.fn();
    const payment = makePayment();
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
            <PaymentFormDialog
              mode="edit"
              initial={payment}
              onSaved={onSaved}
              onCancel={() => {}}
            />
          </ThemeProvider>
        </SafeAreaProvider>,
      );
    });

    // Form opens with editable fields prefilled.
    act(() => {
      const matches = root.root.findAll(
        (node: any) => node.props?.accessibilityLabel === 'Save changes',
        { deep: true },
      );
      const saveBtn = matches.find((node: any) => typeof node.props?.onPress === 'function');
      saveBtn.props.onPress();
    });

    expect(onSaved).toHaveBeenCalledTimes(1);
    const input = onSaved.mock.calls[0][0];
    expect(input.source).toBe('receipt');
    expect(input.paidAt).toEqual(new Date(2026, 9, 5, 11, 0));
    expect(input.upiRef).toBe('UPI-ORIGINAL');
    expect(input.amountPaise).toBe(12000);
    expect(input.payeeName).toBe('Alice');
    expect(input.reviewed).toBe(true);
  });

  it('add mode still uses source "manual"', async () => {
    const onSaved = jest.fn();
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
            <PaymentFormDialog mode="add" onSaved={onSaved} onCancel={() => {}} />
          </ThemeProvider>
        </SafeAreaProvider>,
      );
    });

    // Add mode starts with an empty form: the Save button is disabled until
    // valid values are entered. Fill in amount and payee via the host
    // TextInputs (not the Field wrappers), then save.
    act(() => {
      const amountInput = root.root.findAll(
        (n: any) => n.props?.accessibilityLabel === 'Amount'
          && typeof n.props?.onChangeText === 'function'
          && n.type?.name === 'TextInput',
        { deep: true },
      )[0];
      amountInput.props.onChangeText('120.00');
    });
    act(() => {
      const payeeInput = root.root.findAll(
        (n: any) => n.props?.accessibilityLabel === 'To whom'
          && typeof n.props?.onChangeText === 'function'
          && n.type?.name === 'TextInput',
        { deep: true },
      )[0];
      payeeInput.props.onChangeText('Bob');
    });

    act(() => {
      const matches = root.root.findAll(
        (node: any) => node.props?.accessibilityLabel === 'Save',
        { deep: true },
      );
      const saveBtn = matches.find((node: any) => typeof node.props?.onPress === 'function');
      saveBtn.props.onPress();
    });

    expect(onSaved).toHaveBeenCalledTimes(1);
    const input = onSaved.mock.calls[0][0];
    expect(input.source).toBe('manual');
    expect(input.paidAt).toBeUndefined();
    expect(input.upiRef).toBeUndefined();
    expect(input.amountPaise).toBe(12000);
    expect(input.payeeName).toBe('Bob');
  });
});

// ST11 gap fixes (2026-12-18): icon map, selected colours, amount well focus
// ring, Now button styling, and the Optional note placeholder.
function flatStyle(node: any): any {
  return StyleSheet.flatten(node?.props?.style) as any;
}

function chipFill(root: any, label: string) {
  const text = textNodes(root, label)[0];
  let node = text;
  while (node && !(flatStyle(node).backgroundColor && flatStyle(node).borderRadius !== undefined)) {
    node = node.parent;
  }
  return flatStyle(node)?.backgroundColor;
}

describe('ST11 gap fixes: categories, amount well, Now, note placeholder', () => {
  it('uses the approved icon map for every category', () => {
    const root = renderForm(
      <PaymentFormDialog mode="add" onSaved={() => {}} onCancel={() => {}} />,
    );
    expect(hasIcon(root, 'Utensils')).toBe(true);
    expect(hasIcon(root, 'ShoppingBag')).toBe(true);
    expect(hasIcon(root, 'Receipt')).toBe(true);
    expect(hasIcon(root, 'Car')).toBe(true);
    expect(hasIcon(root, 'ShoppingBasket')).toBe(true);
    expect(hasIcon(root, 'Handshake')).toBe(true);
    expect(hasIcon(root, 'Shapes')).toBe(false);
    expect(hasIcon(root, 'HandCoins')).toBe(false);
  });

  it('fills the selected category chip with primary, and Lending with accent pink', () => {
    const root = renderForm(
      <PaymentFormDialog mode="add" onSaved={() => {}} onCancel={() => {}} />,
    );
    pressChip(root, 'Food');
    expect(chipFill(root, 'Food')).toBe(light.primary);

    pressChip(root, 'Lending');
    expect(chipFill(root, 'Lending')).toBe(light.accentPink);
    expect(chipFill(root, 'Food')).not.toBe(light.primary);
  });

  it('shows an Amount label and a ₹ at the monoLg size', () => {
    const root = renderForm(
      <PaymentFormDialog mode="add" onSaved={() => {}} onCancel={() => {}} />,
    );
    expect(textNodes(root, copy.amount).length).toBeGreaterThanOrEqual(1);
    const rupee = textNodes(root, '₹')[0];
    expect(flatStyle(rupee).fontSize).toBe(typeScale.monoLg.fontSize);
  });

  it('draws a 2px primary focus ring on the amount well while focused', () => {
    const root = renderForm(
      <PaymentFormDialog mode="add" onSaved={() => {}} onCancel={() => {}} />,
    );
    const input = findHostInput(root, copy.amount);
    const well = input.parent;
    expect(flatStyle(well).borderWidth).toBe(borderWidth.thick);
    expect(flatStyle(well).borderColor).not.toBe(light.primary);

    act(() => {
      input.props.onFocus();
    });
    const focused = findHostInput(root, copy.amount).parent;
    expect(flatStyle(focused).borderColor).toBe(light.primary);
    expect(flatStyle(focused).borderWidth).toBe(borderWidth.thick);
  });

  it('styles the Now button as a 2px bordered card with rounded-sm corners', () => {
    const root = renderForm(
      <PaymentFormDialog mode="add" onSaved={() => {}} onCancel={() => {}} />,
    );
    const now = root.root.findAll(
      (n: any) => n.props?.accessibilityLabel === copy.now && typeof n.props?.onPress === 'function',
      { deep: true },
    )[0];
    const style = flatStyle(now);
    expect(style.borderWidth).toBe(borderWidth.thick);
    expect(style.borderRadius).toBe(radii.sm);
    expect(style.backgroundColor).toBe(light.card);
  });

  it('uses Optional note as the note placeholder', () => {
    expect(copy.notePlaceholder).toBe('Optional note');
    const root = renderForm(
      <PaymentFormDialog mode="add" onSaved={() => {}} onCancel={() => {}} />,
    );
    const placeholders = root.root.findAll(
      (n: any) => n.props?.placeholder === 'Optional note',
      { deep: true },
    );
    expect(placeholders.length).toBeGreaterThanOrEqual(1);
  });
});

describe('A 6.5 Delete button', () => {
  it('renders Delete beside Cancel/Save only when onDelete is supplied', () => {
    const plain = renderForm(
      <PaymentFormDialog mode="edit" initial={makePayment()} onSaved={() => {}} onCancel={() => {}} />,
    );
    const plainDelete = plain.root.findAll(
      (n: any) => n.props?.accessibilityLabel === copy.deletePayment,
      { deep: true },
    );
    expect(plainDelete).toHaveLength(0);

    const withDelete = renderForm(
      <PaymentFormDialog
        mode="edit"
        initial={makePayment()}
        onSaved={() => {}}
        onCancel={() => {}}
        onDelete={() => {}}
      />,
    );
    const buttons = withDelete.root.findAll(
      (n: any) =>
        typeof n.props?.accessibilityLabel === 'string' &&
        [copy.deletePayment, copy.cancel, copy.saveChanges].includes(n.props.accessibilityLabel) &&
        n.props?.accessibilityRole === 'button',
      { deep: true },
    );
    const labels = buttons.map((n: any) => n.props.accessibilityLabel);
    expect(labels).toContain(copy.deletePayment);
    expect(labels).toContain(copy.cancel);
    expect(labels).toContain(copy.saveChanges);
  });

  it('calls onDelete when Delete is pressed', () => {
    const onDelete = jest.fn();
    const root = renderForm(
      <PaymentFormDialog
        mode="edit"
        initial={makePayment()}
        onSaved={() => {}}
        onCancel={() => {}}
        onDelete={onDelete}
      />,
    );
    const del = root.root.findAll(
      (n: any) => n.props?.accessibilityLabel === copy.deletePayment && typeof n.props?.onPress === 'function',
      { deep: true },
    )[0];
    act(() => {
      del.props.onPress();
    });
    expect(onDelete).toHaveBeenCalledTimes(1);
  });
});

describe('A 7.3c chosen date', () => {
  it('saves the picked year/month/day, not the day the form opened', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 5, 10, 9, 0));
    try {
      const onSaved = jest.fn();
      const root = renderForm(
        <PaymentFormDialog mode="add" onSaved={onSaved} onCancel={() => {}} />,
      );

      act(() => {
        findHostInput(root, copy.amount).props.onChangeText('120.00');
      });
      act(() => {
        findHostInput(root, copy.toWhom).props.onChangeText('Bob');
      });

      const dateField = root.root.findAll(
        (n: any) =>
          typeof n.props?.accessibilityLabel === 'string' &&
          n.props.accessibilityLabel.startsWith(`${copy.date}:`) &&
          typeof n.props?.onPress === 'function',
        { deep: true },
      )[0];
      expect(dateField).toBeTruthy();
      act(() => {
        dateField.props.onPress();
      });

      const datePicker = mockPickerProps.find((p) => p.mode === 'date');
      expect(datePicker).toBeTruthy();
      act(() => {
        datePicker.onChange({ type: 'set' }, new Date(2026, 0, 15, 9, 0));
      });

      const timePicker = mockPickerProps.find((p) => p.mode === 'time');
      expect(timePicker).toBeTruthy();
      act(() => {
        timePicker.onChange({ type: 'set' }, new Date(2026, 0, 15, 14, 30));
      });

      const save = root.root.findAll(
        (n: any) =>
          n.props?.accessibilityLabel === copy.save &&
          n.props?.accessibilityRole === 'button' &&
          typeof n.props?.onPress === 'function',
        { deep: true },
      )[0];
      await act(async () => {
        await save.props.onPress();
      });

      expect(onSaved).toHaveBeenCalledTimes(1);
      expect(onSaved.mock.calls[0][0].createdAt).toEqual(new Date(2026, 0, 15, 14, 30));
    } finally {
      jest.useRealTimers();
    }
  });
});
