import { useState, useEffect } from 'react';
import { View, TextInput, ToastAndroid } from 'react-native';
import { Text, Button, Toggle, Card, copy } from '../../ui';
import { useTheme } from '../../ui/useTheme';
import { borderWidth, layout, radii, spacing, typeScale } from '../../ui/theme';
import { getLimit, setLimit } from '../../data/settings';

export function LimitSection() {
  const { tokens } = useTheme();
  const [limitOn, setLimitOn] = useState(false);
  const [limitPaise, setLimitPaise] = useState(0);
  const [inputText, setInputText] = useState('');

  useEffect(() => {
    let cancelled = false;
    getLimit().then((val) => {
      if (!cancelled && val && val > 0) {
        setLimitOn(true);
        setLimitPaise(val);
        setInputText(String(val / 100));
      }
    });
    return () => { cancelled = true; };
  }, []);

  const handleToggle = async (on: boolean) => {
    setLimitOn(on);
    if (!on) {
      setLimitPaise(0);
      setInputText('');
      await setLimit(null);
    } else {
      setLimitPaise(0);
      setInputText('0');
    }
  };

  const handleInputChange = (text: string) => {
    setInputText(text);
    const paise = Math.round(parseFloat(text || '0') * 100);
    if (!isNaN(paise) && paise >= 0) {
      setLimitPaise(paise);
    }
  };

  const handleSave = async () => {
    try {
      await setLimit(limitOn ? limitPaise : null);
      ToastAndroid.show('Limit saved', ToastAndroid.SHORT);
    } catch (e) {
      ToastAndroid.show('Failed to save limit', ToastAndroid.SHORT);
    }
  };

  const quickStep = (delta: number) => {
    const newVal = Math.max(0, limitPaise + delta);
    setLimitPaise(newVal);
    setInputText(String(newVal / 100));
  };

  return (
    <Card>
      <View style={{ gap: spacing.md }}>
        <Text style={{ fontFamily: tokens.fontHeading, fontSize: typeScale.titleMd.fontSize, lineHeight: typeScale.titleMd.lineHeight }}>
          {copy.monthlyLimit}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
          <Text style={{ flexShrink: 1 }}>Limit per month</Text>
          <Toggle
            value={limitOn}
            onValueChange={handleToggle}
            accessibilityLabel="Limit per month"
          />
        </View>
        {limitOn && (
          <View style={{ gap: spacing.sm }}>
            <TextInput
              value={inputText}
              onChangeText={handleInputChange}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor={tokens.textMuted}
              style={{
                minHeight: layout.minTarget,
                color: tokens.text,
                fontFamily: tokens.fontNumeric,
                fontSize: typeScale.monoLg.fontSize,
                lineHeight: typeScale.monoLg.lineHeight,
                paddingHorizontal: spacing.md,
                backgroundColor: tokens.surfaceLow,
                borderWidth: borderWidth.thick,
                borderColor: tokens.border,
                borderRadius: radii.md,
              }}
            />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              <Button variant="secondary" onPress={() => quickStep(200000)} style={{ flex: 1, minHeight: layout.minTarget }}>+₹2,000</Button>
              <Button variant="secondary" onPress={() => quickStep(500000)} style={{ flex: 1, minHeight: layout.minTarget }}>+₹5,000</Button>
              <Button variant="secondary" onPress={() => quickStep(-100000)} style={{ flex: 1, minHeight: layout.minTarget }}>−₹1,000</Button>
            </View>
            <Button onPress={handleSave} style={{ minHeight: layout.minTarget }}>Save</Button>
          </View>
        )}
        <Text variant="muted">{copy.limitAlwaysOn}</Text>
      </View>
    </Card>
  );
}
