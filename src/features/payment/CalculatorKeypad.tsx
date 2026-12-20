import React from 'react';
import { Pressable, View } from 'react-native';
import { Delete } from 'lucide-react-native';
import { Text } from '../../ui/Text';
import { useTheme } from '../../ui/useTheme';
import { copy } from '../../ui/copy';
import {
  borderWidth,
  iconSize,
  layout,
  radii,
  spacing,
  typeScale,
} from '../../ui/theme';
import type { CalculatorOperator } from '../../domain/amountCalculator';

export interface CalculatorKeypadProps {
  readonly selectedOperator: CalculatorOperator | null;
  readonly onDigit: (digit: string) => void;
  readonly onDecimal: () => void;
  readonly onOperator: (operator: CalculatorOperator) => void;
  readonly onBackspace: () => void;
}

const OPERATORS: readonly CalculatorOperator[] = ['+', '-', 'x', '/'];
const DIGIT_ROWS: readonly (readonly string[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', 'backspace'],
];

const KEY_MIN_HEIGHT = layout.minTarget + spacing.md;

export function CalculatorKeypad({
  selectedOperator,
  onDigit,
  onDecimal,
  onOperator,
  onBackspace,
}: CalculatorKeypadProps) {
  const { tokens } = useTheme();

  const keyStyle = (selected = false) => ({
    flex: 1,
    minHeight: KEY_MIN_HEIGHT,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderRadius: radii.sm,
    borderWidth: borderWidth.thick,
    borderColor: tokens.border,
    backgroundColor: selected ? tokens.primary : tokens.card,
  });

  const keyTextStyle = (selected = false) => ({
    color: selected ? tokens.onPrimary : tokens.text,
    fontFamily: tokens.fontNumeric,
    fontSize: typeScale.headlineMd.fontSize,
    lineHeight: typeScale.headlineMd.lineHeight,
  });

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {OPERATORS.map((operator) => {
          const selected = selectedOperator === operator;
          return (
            <Pressable
              key={operator}
              testID={`calculator-key-${operator}`}
              accessibilityRole="button"
              accessibilityLabel={operator}
              accessibilityState={{ selected }}
              onPress={() => onOperator(operator)}
              style={keyStyle(selected)}
            >
              <Text style={keyTextStyle(selected)}>{operator}</Text>
            </Pressable>
          );
        })}
      </View>
      {DIGIT_ROWS.map((row, rowIndex) => (
        <View key={rowIndex} style={{ flexDirection: 'row', gap: spacing.sm }}>
          {row.map((key) => {
            if (key === 'backspace') {
              return (
                <Pressable
                  key={key}
                  testID="calculator-key-backspace"
                  accessibilityRole="button"
                  accessibilityLabel={copy.backspace}
                  onPress={onBackspace}
                  style={keyStyle()}
                >
                  <Delete size={iconSize.md} color={tokens.text} />
                </Pressable>
              );
            }
            const isDecimal = key === '.';
            return (
              <Pressable
                key={key}
                testID={`calculator-key-${key}`}
                accessibilityRole="button"
                accessibilityLabel={key}
                onPress={() => (isDecimal ? onDecimal() : onDigit(key))}
                style={keyStyle()}
              >
                <Text style={keyTextStyle()}>{key}</Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
