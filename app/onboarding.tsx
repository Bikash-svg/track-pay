import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { ArrowRight, User } from 'lucide-react-native';
import { setProfile } from '../src/data/settings';
import { greeting } from '../src/domain/greeting';
import { sanitizeName } from '../src/domain/profile';
import { copy } from '../src/ui/copy';
import { useSetOnboarded } from '../src/ui/SplashGate';
import { Button } from '../src/ui/Button';
import { Card } from '../src/ui/Card';
import { Field } from '../src/ui/Field';
import { FolderCard } from '../src/ui/FolderCard';
import { Screen } from '../src/ui/Screen';
import { Text } from '../src/ui/Text';
import { useTheme } from '../src/ui/useTheme';
import { borderWidth, iconSize, layout, radii, spacing, typeScale } from '../src/ui/theme';

// Onboarding step 1 of 1 (single-step per 4a iii). Saves the profile then
// router.replace('/') to land on the Home tab. /onboarding is auto-routed
// by Expo Router; no Stack.Screen entry here (2.4 adds the launch branch).
// "Step 1 of 1" stays retired (owner, 2026-12-14); the header row carries
// Skip only.

export default function OnboardingScreen() {
  const { tokens } = useTheme();
  const [firstName, setFirstName] = useState('');
  const [surname, setSurname] = useState('');
  const [saving, setSaving] = useState(false);
  // 2.4: write onboarded=true back to the gate's context so the tabs layout
  // re-renders with onboarded=true and renders <Tabs> instead of bouncing back
  // to <Redirect>. Called before router.replace('/'), after setProfile resolves.
  const setOnboarded = useSetOnboarded();

  // Live preview only. Does not save until Continue is tapped. Only the
  // first name reaches greeting(); the surname is stored but not shown here,
  // matching COPY.md's "Good morning, {First name}".
  const previewText = greeting(new Date(), sanitizeName(firstName));
  const initials = `${(sanitizeName(firstName) ?? '').charAt(0)}${(sanitizeName(surname) ?? '').charAt(0)}`.toUpperCase();

  const handleSkip = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await setProfile({
        firstName: null,
        surname: null,
        avatarUri: null,
        onboarded: true,
        preferredUpiPackage: null,
      });
      setOnboarded(true);
      router.replace('/');
    } catch (err) {
      if (__DEV__) console.warn('onboarding skip failed', err);
      setSaving(false); // stay on screen, user can retry
    }
  };

  const handleContinue = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await setProfile({
        firstName: sanitizeName(firstName),
        surname: sanitizeName(surname),
        avatarUri: null,
        onboarded: true,
        preferredUpiPackage: null,
      });
      setOnboarded(true);
      router.replace('/');
    } catch (err) {
      if (__DEV__) console.warn('onboarding continue failed', err);
      setSaving(false);
    }
  };

  return (
    <Screen>
      <View style={{ gap: spacing.lg }}>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
          <Button
            variant="secondary"
            onPress={handleSkip}
            disabled={saving}
            accessibilityLabel={copy.skipForNow}
          >
            {copy.skipForNow}
          </Button>
        </View>

        <View>
          <Text
            style={{
              fontFamily: tokens.fontDisplay,
              fontSize: typeScale.displayLgMobile.fontSize,
              lineHeight: typeScale.displayLgMobile.lineHeight,
              letterSpacing: typeScale.displayLgMobile.letterSpacing,
            }}
          >
            {copy.onboardingTitle}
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
            {copy.onboardingSubtitle}
          </Text>
        </View>

        <FolderCard tabColor={tokens.accentCyan}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <View
              style={{
                width: layout.avatarLarge,
                height: layout.avatarLarge,
                borderRadius: layout.avatarLarge / 2,
                backgroundColor: tokens.accentPurple,
                borderWidth: borderWidth.thick,
                borderColor: tokens.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {initials ? (
                <Text
                  style={{
                    color: tokens.onAccent,
                    fontFamily: tokens.fontHeading,
                    fontSize: typeScale.headlineMd.fontSize,
                    lineHeight: typeScale.headlineMd.lineHeight,
                  }}
                >
                  {initials}
                </Text>
              ) : (
                <User size={iconSize.lg} color={tokens.onAccent} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontFamily: tokens.fontHeading,
                  fontSize: typeScale.labelSm.fontSize,
                  lineHeight: typeScale.labelSm.lineHeight,
                  color: tokens.textMuted,
                }}
              >
                {copy.previewLabel}
              </Text>
              <Text
                style={{
                  fontFamily: tokens.fontHeading,
                  fontSize: typeScale.headlineMd.fontSize,
                  lineHeight: typeScale.headlineMd.lineHeight,
                  marginTop: 2,
                }}
              >
                {previewText}
              </Text>
            </View>
          </View>
        </FolderCard>

        <Card>
          <Field
            label={copy.firstName}
            value={firstName}
            onChangeText={setFirstName}
            accessibilityLabel={copy.firstName}
          />
          <Field
            label={copy.surnameOptional}
            value={surname}
            onChangeText={setSurname}
            accessibilityLabel={copy.surnameOptional}
          />
        </Card>

        <Button
          variant="primary"
          onPress={handleContinue}
          disabled={saving}
          accessibilityLabel={copy.continueLabel}
          icon={<ArrowRight size={iconSize.md} color={tokens.onPrimary} />}
          style={{ minHeight: 48, borderRadius: radii.md }}
        >
          {copy.continueLabel}
        </Button>
      </View>
    </Screen>
  );
}
