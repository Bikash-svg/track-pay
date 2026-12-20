import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import React from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BarChart3,
  Home as HomeIcon,
  ReceiptText,
  Settings as SettingsIcon,
} from 'lucide-react-native';
import { Text } from './Text';
import { useTheme } from './useTheme';
import { hardShadow } from './shadow';
import { borderWidth, iconSize, layout, radii, spacing, typeScale } from './theme';

const ICONS = {
  index: HomeIcon,
  home: HomeIcon,
  analytics: BarChart3,
  history: ReceiptText,
  settings: SettingsIcon,
} as const;

export function TabBar({ state, navigation, descriptors }: BottomTabBarProps) {
  const { tokens } = useTheme();
  // paddingBottom = insets.bottom so the bar clears the Android navigation bar
  // on edge-to-edge devices.
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: tokens.card,
        borderTopColor: tokens.border,
        borderTopWidth: borderWidth.thick,
        paddingHorizontal: spacing.xs,
        paddingTop: spacing.xs,
        paddingBottom: insets.bottom,
        minHeight: layout.tabBar,
      }}
    >
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const descriptor = descriptors[route.key];
        const label =
          (descriptor.options.tabBarLabel as string | undefined) ??
          route.name;
        const accessibilityLabel =
          (descriptor.options.tabBarAccessibilityLabel as string | undefined) ??
          label;
        const color = isFocused ? tokens.onPrimary : tokens.textMuted;
        const Icon = ICONS[route.name as keyof typeof ICONS] ?? HomeIcon;
        return (
          <Pressable
            key={route.key}
            accessible
            accessibilityRole="tab"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ selected: isFocused }}
            onPress={() => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            }}
            style={{
              flex: 1,
              minHeight: layout.minTarget,
              justifyContent: 'center',
              alignItems: 'center',
              paddingVertical: spacing.xs,
            }}
          >
            <View
              style={[
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: spacing.xs,
                  minHeight: layout.minTarget,
                  maxWidth: '100%',
                  flexWrap: 'wrap',
                  paddingHorizontal: spacing.sm,
                  borderRadius: radii.sm,
                  backgroundColor: isFocused ? tokens.primary : 'transparent',
                  borderWidth: isFocused ? borderWidth.thick : 0,
                  borderColor: isFocused ? tokens.border : 'transparent',
                },
                isFocused ? hardShadow(tokens.shadow, 'small') : null,
              ]}
            >
              <Icon size={iconSize.md} color={color} />
              <Text
                style={{
                  color,
                  fontFamily: tokens.fontHeading,
                  fontSize: typeScale.labelSm.fontSize,
                  lineHeight: typeScale.labelSm.lineHeight,
                  flexShrink: 1,
                  textAlign: 'center',
                }}
              >
                {label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
