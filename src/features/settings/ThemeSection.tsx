import { View } from 'react-native';
import { Button, Card } from '../../ui';
import { useTheme } from '../../ui/useTheme';
import { layout, spacing } from '../../ui/theme';
import type { ThemeName } from '../../data/settings';

const OPTIONS: { value: ThemeName; label: string }[] = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
  { value: 'auto', label: 'Auto' },
];

export function ThemeSection() {
  const { theme, setTheme } = useTheme();
  return (
    <Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {OPTIONS.map((opt) => (
          <Button
            key={opt.value}
            variant={theme === opt.value ? 'primary' : 'secondary'}
            onPress={() => setTheme(opt.value)}
            style={{ flex: 1, minHeight: layout.minTarget }}
          >
            {opt.label}
          </Button>
        ))}
      </View>
    </Card>
  );
}
