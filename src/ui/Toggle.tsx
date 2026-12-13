import React from 'react';
import { Switch, View } from 'react-native';
import { useTheme } from './useTheme';
import { layout } from './theme';

interface ToggleProps {
  readonly value: boolean;
  readonly onValueChange: (value: boolean) => void;
  readonly accessibilityLabel: string;
  readonly disabled?: boolean;
}

export function Toggle({
  value,
  onValueChange,
  accessibilityLabel,
  disabled = false,
}: ToggleProps) {
  const { tokens } = useTheme();
  return (
    <View style={{ padding: 4, minHeight: layout.minTarget, justifyContent: 'center' }}>
      <Switch
        accessible
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="switch"
        value={value}
        onValueChange={disabled ? undefined : onValueChange}
        disabled={disabled}
        trackColor={{ false: tokens.surfaceHigh, true: tokens.accentGreen }}
        thumbColor={value ? tokens.onAccent : tokens.textMuted}
        ios_backgroundColor={tokens.surfaceHigh}
        style={{ minHeight: layout.minTarget, minWidth: layout.minTarget }}
      />
    </View>
  );
}
