import type { StyleProp, ViewStyle } from 'react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTheme } from './useTheme';
import { borderWidth, layout, radii, spacing, typeScale } from './theme';

interface ChipProps {
  readonly children: React.ReactNode;
  readonly style?: StyleProp<ViewStyle>;
  readonly selected?: boolean;
  readonly onPress?: () => void;
  // D4.8: optional leading icon, rendered before the label.
  readonly icon?: React.ReactNode;
  // ST9: optional selected fill (category chips: primary; Lending: accent pink).
  readonly selectedColor?: string;
}

export function Chip({ children, style, selected, onPress, icon, selectedColor }: ChipProps) {
  const { tokens } = useTheme();
  const content = (
    <View
      style={[
        {
          backgroundColor: selected ? (selectedColor ?? tokens.accentAmber) : tokens.surfaceLow,
          borderColor: tokens.border,
          borderWidth: borderWidth.thick,
          borderRadius: radii.full,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xs,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.xs,
          minHeight: 28,
          maxWidth: '100%',
          flexWrap: 'wrap',
        },
        style,
      ]}
    >
      {icon}
      <Text
        style={{
          color: selected ? tokens.onAccent : tokens.text,
          fontFamily: tokens.fontHeading,
          fontSize: typeScale.labelSm.fontSize,
          lineHeight: typeScale.labelSm.lineHeight,
          flexShrink: 1,
        }}
      >
        {children}
      </Text>
    </View>
  );

  if (onPress === undefined) return content;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{ minHeight: layout.minTarget, minWidth: layout.minTarget, maxWidth: '100%', justifyContent: 'center' }}
    >
      {content}
    </Pressable>
  );
}
