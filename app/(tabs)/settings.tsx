import { View } from 'react-native';
import { Screen } from '../../src/ui/Screen';
import { Text } from '../../src/ui/Text';
import { copy } from '../../src/ui/copy';
import { spacing, typeScale } from '../../src/ui/theme';
import { useTheme } from '../../src/ui/useTheme';
import { ProfileSection } from '../../src/features/settings/ProfileSection';
import { ThemeSection } from '../../src/features/settings/ThemeSection';
import { LimitSection } from '../../src/features/settings/LimitSection';
import { RemindersSection } from '../../src/features/settings/RemindersSection';
import { DataSection } from '../../src/features/settings/DataSection';

export default function SettingsScreen() {
  const { tokens } = useTheme();
  return (
    <Screen padTop={false}>
      <View style={{ gap: spacing.lg }}>
        <Text
          style={{
            fontFamily: tokens.fontDisplay,
            fontSize: typeScale.displayLgMobile.fontSize,
            lineHeight: typeScale.displayLgMobile.lineHeight,
          }}
        >
          {copy.settingsTitle}
        </Text>
        <ProfileSection />
        <ThemeSection />
        <LimitSection />
        <RemindersSection />
        <DataSection />
        <Text variant="muted">{copy.privacyFooter}</Text>
      </View>
    </Screen>
  );
}
