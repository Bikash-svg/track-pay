import type { ViewStyle } from 'react-native';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Money } from './Money';
import { StatusTag } from './StatusTag';
import { Text } from './Text';
import { useTheme } from './useTheme';
import { hardShadow } from './shadow';
import { borderWidth, layout, radii, spacing, typeScale } from './theme';
import type { PaymentDirection } from '../data/payments';

export type PayRowStatus = 'Done' | 'Failed' | 'Pending' | 'Lended';

interface PayRowProps {
  readonly avatarLetter: string;
  readonly name: string;
  readonly amountPaise: number;
  readonly status: PayRowStatus;
  readonly date: string;
  readonly category?: string;
  readonly notVerified?: boolean;
  readonly direction?: PaymentDirection;
  readonly onPress?: () => void;
  readonly accessibilityLabel?: string;
  readonly style?: ViewStyle;
}

const MONOGRAM_KEYS = [
  'accentGreen',
  'accentCyan',
  'accentPink',
  'accentPurple',
  'accentAmber',
] as const;

function monogramColour(name: string, tokens: Record<string, string>): string {
  const code = name.length > 0 ? name.charCodeAt(0) : 0;
  return tokens[MONOGRAM_KEYS[code % MONOGRAM_KEYS.length]];
}

export function PayRow({
  avatarLetter,
  name,
  amountPaise,
  status,
  date,
  category,
  notVerified = false,
  direction,
  onPress,
  accessibilityLabel,
  style,
}: PayRowProps) {
  const { tokens } = useTheme();
  const parts: ViewStyle[] = [
    {
      backgroundColor: tokens.card,
      borderColor: tokens.border,
      borderWidth: borderWidth.thick,
      borderRadius: radii.md,
      flexDirection: 'row',
      alignItems: 'center',
      padding: spacing.lg,
      minHeight: 60,
      maxWidth: '100%',
    },
    hardShadow(tokens.shadow, 'small'),
  ];
  if (style) parts.push(style);
  return (
    <Pressable
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? name}
      onPress={onPress}
      style={parts}
    >
      <View
        style={{
          width: layout.avatar,
          height: layout.avatar,
          borderRadius: layout.avatar / 2,
          backgroundColor: monogramColour(name, tokens),
          borderWidth: borderWidth.thick,
          borderColor: tokens.border,
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: spacing.md,
        }}
      >
        <Text
          style={{
            color: tokens.onAccent,
            fontFamily: tokens.fontHeading,
            fontSize: typeScale.titleMd.fontSize,
            lineHeight: typeScale.titleMd.lineHeight,
          }}
        >
          {avatarLetter}
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontFamily: tokens.fontHeading,
            fontSize: typeScale.titleMd.fontSize,
            lineHeight: typeScale.titleMd.lineHeight,
            flexShrink: 1,
          }}
        >
          {name}
        </Text>
        {notVerified ? <Text variant="muted">Not verified</Text> : null}
        <Text
          variant="muted"
          style={{
            fontFamily: tokens.fontNumeric,
            fontSize: typeScale.monoSm.fontSize,
            lineHeight: typeScale.monoSm.lineHeight,
            flexShrink: 1,
          }}
        >
          <Money paise={amountPaise} />{category ? ` · ${category}` : ''} · {date}
        </Text>
      </View>
      <View style={{ marginLeft: spacing.sm, alignItems: 'flex-end', gap: spacing.xs }}>
        <StatusTag status={status} />
        {direction === 'received' ? <StatusTag status="Received" /> : null}
      </View>
    </Pressable>
  );
}
