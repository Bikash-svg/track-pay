import type { ViewStyle } from 'react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from './useTheme';
import { copy } from './copy';
import { borderWidth, radii, spacing, typeScale } from './theme';

export type StatusTagStatus = 'Done' | 'Failed' | 'Pending' | 'Lended' | 'Received';

interface StatusTagProps {
  readonly status: StatusTagStatus;
  readonly style?: ViewStyle;
}

const STATUS_CONFIG: Record<
  StatusTagStatus,
  { bg: 'accentGreen' | 'error' | 'accentAmber' | 'accentPink' | 'positive'; color: 'onAccent' | 'onError' }
> = {
  Done: { bg: 'accentGreen', color: 'onAccent' },
  Failed: { bg: 'error', color: 'onError' },
  Pending: { bg: 'accentAmber', color: 'onAccent' },
  Lended: { bg: 'accentPink', color: 'onAccent' },
  Received: { bg: 'positive', color: 'onAccent' },
};

export function StatusTag({ status, style }: StatusTagProps) {
  const { tokens } = useTheme();
  const config = STATUS_CONFIG[status];
  const parts: ViewStyle[] = [
    {
      backgroundColor: tokens[config.bg],
      borderColor: tokens.border,
      borderWidth: borderWidth.thick,
      borderRadius: radii.full,
      paddingHorizontal: spacing.sm,
      paddingVertical: 2,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 24,
    },
  ];
  if (style) parts.push(style);
  return (
    <View style={parts}>
      <Text
        style={{
          color: tokens[config.color],
          fontFamily: tokens.fontHeading,
          fontSize: typeScale.labelSm.fontSize,
          lineHeight: typeScale.labelSm.lineHeight,
        }}
      >
        {status === 'Lended' ? copy.lended : status === 'Received' ? copy.received : status}
      </Text>
    </View>
  );
}
