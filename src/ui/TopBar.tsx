import React, { useEffect, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScanQrCode, User } from 'lucide-react-native';
import { Text } from './Text';
import { useTheme } from './useTheme';
import { copy } from './copy';
import { getProfile } from '../data/settings';
import { borderWidth, iconSize, layout, radii, spacing, typeScale } from './theme';

interface TopBarProps {
  readonly children?: ReactNode;
  // Optional override. When omitted, the bar reads the local profile once on
  // mount and derives the monogram from the saved name.
  readonly initials?: string;
  readonly onProfilePress?: () => void;
}

function deriveInitials(firstName: string | null, surname: string | null): string {
  const first = (firstName ?? '').trim().charAt(0);
  const last = (surname ?? '').trim().charAt(0);
  return `${first}${last}`.toUpperCase();
}

// 3.6 Top bar. Brand badge + name left, profile monogram right.
// 4-B.0 (2026-10-28): bell removed (D20, item 10). Handles its own safe-area
// top inset via insets.top; tab screens pass padTop={false} to Screen to avoid
// double padding.
export function TopBar({ children, initials, onProfilePress }: TopBarProps) {
  const { tokens } = useTheme();
  const insets = useSafeAreaInsets();
  const [storedInitials, setStoredInitials] = useState('');

  useEffect(() => {
    if (initials !== undefined) return;
    let mounted = true;
    void getProfile()
      .then((profile) => {
        if (mounted) {
          setStoredInitials(deriveInitials(profile.firstName, profile.surname));
        }
      })
      .catch(() => {
        if (mounted) setStoredInitials('');
      });
    return () => {
      mounted = false;
    };
  }, [initials]);

  const monogram = initials ?? storedInitials;
  const profileHandler = onProfilePress ?? (() => router.push('/settings'));

  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          paddingTop: insets.top + spacing.md,
          paddingHorizontal: spacing.page,
          paddingBottom: spacing.md,
          minHeight: layout.topBar,
          backgroundColor: tokens.canvas,
          borderBottomColor: tokens.border,
          borderBottomWidth: borderWidth.thick,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: radii.sm,
              backgroundColor: tokens.primary,
              borderWidth: borderWidth.thick,
              borderColor: tokens.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ScanQrCode size={iconSize.md} color={tokens.onPrimary} />
          </View>
          <Text
            style={{
              fontFamily: tokens.fontHeading,
              fontSize: typeScale.headlineMd.fontSize,
              lineHeight: typeScale.headlineMd.lineHeight,
            }}
          >
            {copy.appName}
          </Text>
        </View>
        <Pressable
          onPress={profileHandler}
          accessibilityRole="button"
          accessibilityLabel={copy.profile}
          style={{
            width: layout.minTarget,
            height: layout.minTarget,
            minWidth: layout.minTarget,
            minHeight: layout.minTarget,
            borderRadius: layout.minTarget / 2,
            backgroundColor: tokens.accentPurple,
            borderWidth: borderWidth.thick,
            borderColor: tokens.border,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          {monogram ? (
            <Text
              style={{
                color: tokens.onAccent,
                fontFamily: tokens.fontHeading,
                fontSize: typeScale.labelLg.fontSize,
                lineHeight: typeScale.labelLg.lineHeight,
              }}
            >
              {monogram}
            </Text>
          ) : (
            <User size={iconSize.md} color={tokens.onAccent} />
          )}
        </Pressable>
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}
