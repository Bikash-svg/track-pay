import type { TextStyle, ViewStyle } from 'react-native';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTheme } from './useTheme';
import { hardShadow } from './shadow';
import { borderWidth, layout, radii, spacing, typeScale } from './theme';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'text';

interface ButtonProps {
  readonly variant?: ButtonVariant;
  readonly children: React.ReactNode;
  readonly onPress?: () => void;
  readonly disabled?: boolean;
  readonly accessibilityLabel?: string;
  readonly style?: ViewStyle;
  // The Stitch buttons carry a leading 20 px icon. Optional and additive so
  // every existing call site renders unchanged.
  readonly icon?: React.ReactNode;
  readonly loading?: boolean;
}

export function Button({
  variant = 'primary',
  children,
  onPress,
  disabled = false,
  accessibilityLabel,
  style,
  icon,
  loading = false,
}: ButtonProps) {
  const { tokens } = useTheme();
  const [pressed, setPressed] = useState(false);
  const isText = variant === 'text';
  let bg: string;
  let color: string;
  if (isText) {
    bg = 'transparent';
    color = tokens.primaryText;
  } else if (variant === 'secondary') {
    bg = tokens.card;
    color = tokens.text;
  } else if (variant === 'danger') {
    bg = tokens.error;
    color = tokens.onError;
  } else {
    bg = tokens.primary;
    color = tokens.onPrimary;
  }
  const inactive = disabled || loading;
  const parts: ViewStyle[] = [
    {
      minHeight: layout.minTarget,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: spacing.sm,
      borderRadius: radii.md,
      paddingHorizontal: spacing.lg,
      maxWidth: '100%',
      flexWrap: 'wrap',
      backgroundColor: disabled ? tokens.surfaceHigh : bg,
      borderWidth: isText ? 0 : borderWidth.thick,
      borderColor: isText ? 'transparent' : tokens.border,
      opacity: disabled ? 0.7 : undefined,
    },
  ];
  if (!isText && !disabled) parts.push(hardShadow(tokens.shadow, 'small'));
  if (!isText && pressed && !inactive) {
    parts.push({
      transform: [{ translateX: 2 }, { translateY: 2 }],
      shadowOpacity: 0,
      elevation: 0,
    });
  }
  if (style) parts.push(style);
  const textStyle: TextStyle = {
    color,
    fontFamily: tokens.fontHeading,
    fontSize: typeScale.labelLg.fontSize,
    lineHeight: typeScale.labelLg.lineHeight,
    flexShrink: 1,
    textAlign: 'center',
  };
  return (
    <Pressable
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: inactive }}
      disabled={inactive}
      onPress={inactive ? undefined : onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={parts}
    >
      {icon ? <View>{icon}</View> : null}
      <Text style={textStyle}>{children}</Text>
    </Pressable>
  );
}
