import type { ViewStyle } from 'react-native';
import type { TextInputProps } from 'react-native';
import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { Text } from './Text';
import { useTheme } from './useTheme';
import { borderWidth, layout, radii, spacing, typeScale } from './theme';

interface FieldProps {
  readonly label: string;
  readonly value: string;
  readonly onChangeText: (text: string) => void;
  readonly error?: string;
  readonly accessibilityLabel?: string;
  readonly style?: ViewStyle;
  // D4.8 designed payment form: optional placeholder and a leading icon
  // rendered inside the field container, before the TextInput. Additive;
  // existing callers are unchanged.
  readonly placeholder?: string;
  readonly icon?: React.ReactNode;
  // 4.1: additive passthrough so AmountField can ask for a decimal keyboard
  // without Field knowing anything about money. Optional, defaults to the
  // TextInput default. Nothing else in Field changes.
  readonly keyboardType?: 'default' | 'numeric' | 'decimal-pad';
  // 4.1 focus-advance (owner-requested scope exception): the keyboard's
  // return-key behaviour and the handler it calls. AmountField wires
  // returnKeyType="next" + submitBehavior="submit" so tapping Next on the
  // numeric keyboard moves focus to "To whom" instead of submitting.
  readonly returnKeyType?: TextInputProps['returnKeyType'];
  readonly submitBehavior?: TextInputProps['submitBehavior'];
  readonly onSubmitEditing?: TextInputProps['onSubmitEditing'];
  // React 19: ref is a normal prop on function components, so Field can be
  // ref'd without forwardRef. The dialog holds the "To whom" ref here.
  readonly ref?: React.Ref<TextInput>;
}

export function Field({
  label,
  value,
  onChangeText,
  error,
  accessibilityLabel,
  style,
  placeholder,
  icon,
  keyboardType,
  returnKeyType,
  submitBehavior,
  onSubmitEditing,
  ref,
}: FieldProps) {
  const { tokens } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={[{ marginBottom: spacing.lg, maxWidth: '100%' }, style]}>
      <Text
        variant="secondary"
        style={{
          fontFamily: tokens.fontHeading,
          fontSize: typeScale.labelSm.fontSize,
          lineHeight: typeScale.labelSm.lineHeight,
          marginBottom: spacing.xs,
          flexShrink: 1,
        }}
      >
        {label}
      </Text>
      <View
        style={{
          backgroundColor: focused ? tokens.surfaceMid : tokens.surfaceLow,
          borderColor: focused ? tokens.primary : tokens.border,
          borderWidth: borderWidth.thick,
          borderRadius: radii.sm,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          minHeight: layout.minTarget,
          maxWidth: '100%',
          paddingHorizontal: spacing.md,
        }}
      >
        {icon}
        <TextInput
          accessible
          accessibilityLabel={accessibilityLabel ?? label}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          returnKeyType={returnKeyType}
          submitBehavior={submitBehavior}
          onSubmitEditing={onSubmitEditing}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          placeholderTextColor={tokens.textMuted}
          ref={ref}
          style={{
            flex: 1,
            flexShrink: 1,
            color: tokens.text,
            fontFamily: tokens.fontBody,
            fontSize: typeScale.bodyMd.fontSize,
            minHeight: layout.minTarget - 2,
            paddingVertical: spacing.sm,
          }}
        />
      </View>
      {error && <Text variant="muted">{error}</Text>}
    </View>
  );
}
