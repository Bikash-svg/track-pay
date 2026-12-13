import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScanQrCode } from 'lucide-react-native';
import Constants from 'expo-constants';
import { Text } from './Text';
import { copy } from './copy';
import { useTheme } from './useTheme';
import { hardShadow } from './shadow';
import {
  borderWidth,
  iconSize,
  layout,
  radii,
  spacing,
  typeScale,
} from './theme';

// Step 2.2's splash gate child, restyled to DESIGN-STITCH.md §5.1 (ST3).
// The gate and hideAsync flow live in SplashGate and are unchanged. This
// component remains indeterminate: the gate swaps it out when loading ends.

// useNativeDriver is false, not true. The native driver can only drive opacity
// and transform; animating the `width` style property on it throws
// "Style property 'width' is not supported by native animated module" at
// anim.start(). JS driver is fine here — the splash is under a second.
const BAR_DURATION = 500;

export function Splash() {
  const { tokens } = useTheme();
  const insets = useSafeAreaInsets();
  const width = useRef(new Animated.Value(0)).current;
  const version = Constants.expoConfig?.version ?? '1.0.0';

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(width, {
          toValue: 1,
          duration: BAR_DURATION,
          useNativeDriver: false,
        }),
        Animated.timing(width, {
          toValue: 0,
          duration: BAR_DURATION,
          useNativeDriver: false,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [width]);

  const barWidth = width.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: tokens.canvas,
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + spacing.lg,
        },
      ]}
      accessibilityLabel={`${copy.appName}, loading`}
    >
      <View
        style={[
          styles.versionBadge,
          {
            top: insets.top + spacing.lg,
            backgroundColor: tokens.accentAmber,
            borderColor: tokens.border,
          },
        ]}
      >
        <Text
          style={{
            color: tokens.onAccent,
            fontFamily: tokens.fontNumeric,
            fontSize: typeScale.monoSm.fontSize,
            lineHeight: typeScale.monoSm.lineHeight,
          }}
        >
          {copy.versionBadge(version)}
        </Text>
      </View>

      <View style={styles.centre}>
        <View
          style={[
            styles.brandMark,
            {
              backgroundColor: tokens.primary,
              borderColor: tokens.border,
            },
            hardShadow(tokens.shadow),
          ]}
        >
          <ScanQrCode size={iconSize.xxl} color={tokens.onPrimary} />
        </View>
        <Text
          style={{
            fontFamily: tokens.fontDisplay,
            fontSize: typeScale.displayLg.fontSize,
            lineHeight: typeScale.displayLg.lineHeight,
            letterSpacing: typeScale.displayLg.letterSpacing,
            marginTop: spacing.lg,
          }}
        >
          {copy.appName}
        </Text>
        <Text
          variant="muted"
          style={{
            fontFamily: tokens.fontBodyMedium,
            fontSize: typeScale.bodyMd.fontSize,
            lineHeight: typeScale.bodyMd.lineHeight,
            marginTop: spacing.xs,
          }}
        >
          {copy.splashTagline}
        </Text>
        <View
          style={[
            styles.barTrack,
            {
              backgroundColor: tokens.card,
              borderColor: tokens.border,
            },
          ]}
          accessibilityElementsHidden
        >
          <Animated.View
            style={[
              styles.barFill,
              { backgroundColor: tokens.accentGreen, borderRightColor: tokens.border, width: barWidth },
            ]}
          />
        </View>
        <Text
          variant="muted"
          style={{
            fontFamily: tokens.fontNumeric,
            fontSize: typeScale.monoSm.fontSize,
            lineHeight: typeScale.monoSm.lineHeight,
            marginTop: spacing.sm,
          }}
        >
          {copy.splashLoading}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.page,
  },
  versionBadge: {
    position: 'absolute',
    right: spacing.page,
    borderWidth: borderWidth.thick,
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  centre: {
    alignItems: 'center',
  },
  brandMark: {
    width: layout.brandMark,
    height: layout.brandMark,
    borderRadius: radii.lg,
    borderWidth: borderWidth.thick,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barTrack: {
    width: layout.progressWidth,
    maxWidth: '100%',
    height: layout.progressHeight,
    borderRadius: radii.full,
    borderWidth: borderWidth.thick,
    overflow: 'hidden',
    marginTop: spacing.xl,
  },
  barFill: {
    height: '100%',
    borderRightWidth: borderWidth.thick,
  },
});
