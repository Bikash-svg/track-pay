// Metric text for Analytics (Step B D4.4). JetBrains Mono with tabular
// numerals for every amount, percentage, date digit and counter.
// Accepts a value in integer paise and formats it through formatMoney.
//
// All colour and size values come from tokens only.
//
import React from 'react';
import type { StyleProp, TextStyle } from 'react-native';
import { Text } from './Text';
import { formatMoney } from './Money';
import { useTheme } from './useTheme';
import { typeScale } from './theme';

type MetricSize = 'hero' | 'medium' | 'small';

interface MetricTextProps {
  readonly value: number; // paise
  readonly size?: MetricSize;
  readonly color?: string;
  readonly style?: StyleProp<TextStyle>;
}

const SIZE_TO_STYLE = {
  hero: typeScale.monoLg,
  medium: typeScale.monoMd,
  small: typeScale.monoSm,
} as const;

export function MetricText({
  value,
  size = 'medium',
  color,
  style,
}: MetricTextProps) {
  const { tokens } = useTheme();
  const type = SIZE_TO_STYLE[size];

  return (
    <Text
      variant="numeric"
      style={[
        {
          fontSize: type.fontSize,
          lineHeight: type.lineHeight,
          color: color ?? tokens.text,
        },
        style,
      ]}
    >
      {formatMoney(value)}
    </Text>
  );
}
