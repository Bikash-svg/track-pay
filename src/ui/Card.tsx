import type { ViewStyle } from 'react-native';
import React from 'react';
import { View } from 'react-native';
import { useTheme } from './useTheme';
import { hardShadow } from './shadow';
import { borderWidth, radii, spacing } from './theme';

interface CardProps {
  readonly children: React.ReactNode;
  readonly style?: ViewStyle;
}

export function Card({ children, style }: CardProps) {
  const { tokens } = useTheme();
  const parts: ViewStyle[] = [
    {
      backgroundColor: tokens.card,
      borderColor: tokens.border,
      borderWidth: borderWidth.thick,
      borderRadius: radii.md,
      padding: spacing.lg,
    },
    hardShadow(tokens.shadow),
  ];
  if (style) parts.push(style);
  return <View style={parts}>{children}</View>;
}
