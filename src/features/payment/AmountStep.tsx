import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { X } from 'lucide-react-native';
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
import { parseAmount } from '../../domain/amount';
import {
  acceptCalculatorResult,
  calculatorExpression,
  calculatorResultPaise,
  calculatorStateFromPaise,
  calculatorValuePaise,
  formatCalculatorMoney,
  pressCalculatorKey,
  type CalculatorKey,
  type CalculatorOperator,
  type CalculatorState,
} from '../../domain/amountCalculator';
import { CalculatorKeypad } from './CalculatorKeypad';

export interface AmountStepProps {
  readonly initialAmountPaise: number | null;
  readonly onAdd: (paise: number) => void;
  readonly onClose: () => void;
  readonly title?: string;
}

function directDisplay(entry: string): string {
  if (entry === '') return formatCalculatorMoney(0);
  const parsed = parseAmount(entry);
  if ('paise' in parsed) return formatCalculatorMoney(parsed.paise);
  return `\u20b9${entry}`;
}

export function AmountStep({ initialAmountPaise, onAdd, onClose, title }: AmountStepProps) {
  const { tokens } = useTheme();
  const [state, setState] = useState<CalculatorState>(() =>
    calculatorStateFromPaise(initialAmountPaise),
  );

  const value = calculatorValuePaise(state);
  const expression = calculatorExpression(state);
  const resultPaise = calculatorResultPaise(state);

  const press = (key: CalculatorKey) => {
    setState((current) => pressCalculatorKey(current, key));
  };
  const pressOperator = (operator: CalculatorOperator) => press(operator);

  const showResultPill = expression !== null && resultPaise !== null;
  const pendingEntry =
    expression !== null && resultPaise === null
      ? state.entry === ''
        ? formatCalculatorMoney(0)
        : `\u20b9${state.entry}`
      : null;

  return (
    <View style={{ flex: 1, backgroundColor: tokens.canvas }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: spacing.sm,
          paddingHorizontal: spacing.page,
          paddingTop: spacing.page,
        }}
      >
        <Text
          style={{
            flexShrink: 1,
            fontFamily: tokens.fontHeading,
            fontSize: typeScale.headlineMd.fontSize,
            lineHeight: typeScale.headlineMd.lineHeight,
          }}
        >
          {title ?? copy.addPayment}
        </Text>
        <Pressable
          testID="add-payment-close"
          accessibilityRole="button"
          accessibilityLabel={copy.close}
          onPress={onClose}
          style={{
            width: layout.minTarget,
            height: layout.minTarget,
            borderRadius: layout.minTarget / 2,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: tokens.surfaceLow,
            borderWidth: borderWidth.thick,
            borderColor: tokens.border,
          }}
        >
          <X size={iconSize.md} color={tokens.text} />
        </Pressable>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          gap: spacing.lg,
          padding: spacing.page,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View
          testID="amount-display-card"
          style={{
            flex: 1,
            width: '100%',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.sm,
          }}
        >
          {expression !== null ? (
            <Text
              variant="muted"
              style={{
                alignSelf: 'center',
                textAlign: 'center',
                fontFamily: tokens.fontNumeric,
                fontSize: typeScale.monoMd.fontSize,
                lineHeight: typeScale.monoMd.lineHeight,
                flexShrink: 1,
              }}
            >
              {expression}
            </Text>
          ) : null}

          {showResultPill && resultPaise !== null ? (
            <Pressable
              testID="amount-result"
              accessibilityRole="button"
              accessibilityLabel={copy.acceptResult(formatCalculatorMoney(resultPaise))}
              onPress={() => setState(acceptCalculatorResult(state))}
              style={{
                alignSelf: 'center',
                backgroundColor: tokens.primary,
                borderColor: tokens.border,
                borderWidth: borderWidth.thick,
                borderRadius: radii.full,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.sm,
                maxWidth: '100%',
                minHeight: layout.minTarget,
                justifyContent: 'center',
              }}
            >
              <Text
                style={{
                  color: tokens.onPrimary,
                  fontFamily: tokens.fontNumeric,
                  fontSize: typeScale.monoLg.fontSize,
                  lineHeight: typeScale.monoLg.lineHeight,
                  flexShrink: 1,
                }}
              >
                {`= ${formatCalculatorMoney(resultPaise)}`}
              </Text>
            </Pressable>
          ) : (
            <Text
              style={{
                alignSelf: 'center',
                textAlign: 'center',
                color: tokens.text,
                fontFamily: tokens.fontNumeric,
                fontSize: typeScale.displayXl.fontSize,
                lineHeight: typeScale.displayXl.lineHeight,
                flexShrink: 1,
              }}
            >
              {pendingEntry ?? directDisplay(state.entry)}
            </Text>
          )}

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {value !== null ? (
              <Pressable
                testID="amount-add"
                accessibilityRole="button"
                accessibilityLabel={copy.add}
                onPress={() => onAdd(value)}
                style={{
                  minHeight: layout.minTarget,
                  paddingHorizontal: spacing.lg,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: tokens.primary,
                  borderColor: tokens.border,
                  borderWidth: borderWidth.thick,
                  borderRadius: radii.full,
                }}
              >
                <Text
                  style={{
                    color: tokens.onPrimary,
                    fontFamily: tokens.fontHeading,
                    fontSize: typeScale.labelLg.fontSize,
                    lineHeight: typeScale.labelLg.lineHeight,
                  }}
                >
                  {copy.add}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        <CalculatorKeypad
          selectedOperator={state.operator}
          onDigit={(digit) => press(digit as CalculatorKey)}
          onDecimal={() => press('.')}
          onOperator={pressOperator}
          onBackspace={() => press('backspace')}
        />
      </ScrollView>
    </View>
  );
}
