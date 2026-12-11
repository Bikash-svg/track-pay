// Step 9.2 — primitive accessibility audit (verification only).
//
// Checks the three shared primitives that carry interactive or status meaning:
//   - Button: 44 px target, button role, accessible, a usable label
//   - StatusTag: a text label for every status, never colour alone
//   - PayRow: 44 px+ row, a label (explicit or payee name), status text
//
// No product code is changed by this step. Anything that fails is reported to
// the owner instead of being fixed here.

import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { StyleSheet } from 'react-native';
import { ThemeProvider } from '../useTheme';
import { Button } from '../Button';
import { StatusTag, type StatusTagStatus } from '../StatusTag';
import { PayRow } from '../PayRow';

function render(node: React.ReactNode) {
  let root: any;
  act(() => {
    root = create(<ThemeProvider>{node}</ThemeProvider>);
  });
  return root;
}

// Accepts either the renderer result or a single test instance.
function allText(target: any): string {
  const root = target?.root ?? target;
  return root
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

function controls(root: any) {
  return root.root.findAll(
    (node: any) =>
      node.props?.accessibilityRole === 'button' &&
      typeof node.props?.onPress === 'function',
    { deep: true },
  );
}

function minHeightOf(node: any): number | undefined {
  const flat = StyleSheet.flatten(node.props?.style) as
    | { minHeight?: number }
    | undefined;
  return flat?.minHeight;
}

describe('9.2 Button primitive', () => {
  it('renders a 44 px accessible button whose visible text is its label', () => {
    const root = render(<Button onPress={() => {}}>Save</Button>);
    const [button] = controls(root);

    expect(button).toBeDefined();
    expect(button.props.accessible).toBe(true);
    expect(button.props.accessibilityRole).toBe('button');
    expect(minHeightOf(button)).toBeGreaterThanOrEqual(44);
    // No explicit label: the text child is the label.
    expect(button.props.accessibilityLabel).toBeUndefined();
    expect(allText(button)).toContain('Save');
  });

  it('uses an explicit accessibilityLabel when one is provided', () => {
    const root = render(
      <Button onPress={() => {}} accessibilityLabel="Add payment">
        Add
      </Button>,
    );
    const [button] = controls(root);

    expect(button.props.accessibilityLabel).toBe('Add payment');
    expect(minHeightOf(button)).toBeGreaterThanOrEqual(44);
  });

  it('keeps the 44 px target for the text variant', () => {
    const root = render(
      <Button variant="text" onPress={() => {}}>
        History
      </Button>,
    );
    const [button] = controls(root);

    expect(minHeightOf(button)).toBeGreaterThanOrEqual(44);
    expect(allText(button)).toContain('History');
  });
});

describe('9.2 StatusTag primitive', () => {
  const cases: ReadonlyArray<[StatusTagStatus, string]> = [
    ['Done', 'Done'],
    ['Failed', 'Failed'],
    ['Pending', 'Pending'],
    ['Lended', 'Lended'],
  ];

  it.each(cases)('renders %s as text, not colour alone', (status, expected) => {
    const root = render(<StatusTag status={status} />);
    expect(allText(root)).toContain(expected);
  });
});

describe('9.2 PayRow primitive', () => {
  it('is a 44 px+ button labelled by its payee and shows the status text', () => {
    const root = render(
      <PayRow
        avatarLetter="A"
        name="Alice"
        amountPaise={10000}
        status="Done"
        date="5 Oct"
        category="Food"
        onPress={() => {}}
      />,
    );
    const [row] = controls(root);

    expect(row).toBeDefined();
    expect(row.props.accessible).toBe(true);
    expect(row.props.accessibilityLabel).toBe('Alice');
    expect(minHeightOf(row)).toBeGreaterThanOrEqual(44);

    const text = allText(root);
    expect(text).toContain('Alice');
    expect(text).toContain('₹100');
    expect(text).toContain('Done');
  });

  it('prefers an explicit accessibilityLabel when one is provided', () => {
    const root = render(
      <PayRow
        avatarLetter="A"
        name="Alice"
        amountPaise={10000}
        status="Lended"
        date="5 Oct"
        accessibilityLabel="Alice, Shopping"
        onPress={() => {}}
      />,
    );
    const [row] = controls(root);

    expect(row.props.accessibilityLabel).toBe('Alice, Shopping');
    expect(allText(root)).toContain('Lended');
  });
});
