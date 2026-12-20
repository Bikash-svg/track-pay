import { useState, useEffect } from 'react';
import {
  View,
  Linking,
  Platform,
  Pressable,
  KeyboardAvoidingView,
  ScrollView,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Text, Button, Toggle, Card, copy } from '../../ui';
import { useTheme } from '../../ui/useTheme';
import { borderWidth, layout, radii, spacing, typeScale } from '../../ui/theme';
import {
  getReminderTimes,
  setReminderTimes,
  getQuietHours,
  setQuietHours,
  getLockScreenDetails,
  setLockScreenDetails,
  getBackupReminder,
  setBackupReminder,
} from '../../data/settings';

const MAX_TIMES = 6;
const TIME_REGEX = /^([01]?\d|2[0-3]):[0-5]\d$/;
const DEFAULT_TIMES = ['10:00', '14:00', '18:00', '21:00'];

// Formats a "HH:MM" time string to 12-hour clock, e.g. "23:00" → "11 pm".
function formatTime12h(time: string): string {
  const [h, m] = time.split(':').map(Number);
  if (isNaN(h) || isNaN(m)) return time;
  const period = h >= 12 ? 'pm' : 'am';
  const hour12 = h % 12 || 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function RemindersSection() {
  const { tokens } = useTheme();
  const [remindersOn, setRemindersOn] = useState(true);
  const [reminderTimes, setReminderTimesState] = useState<string[]>([]);
  const [quietFrom, setQuietFrom] = useState('');
  const [quietTo, setQuietTo] = useState('');
  const [lockScreenOn, setLockScreenOn] = useState(false);
  const [backupReminderOn, setBackupReminderOn] = useState(true);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [pickerDate, setPickerDate] = useState(new Date());
  const [showQuietFromPicker, setShowQuietFromPicker] = useState(false);
  const [quietFromDate, setQuietFromDate] = useState(new Date());
  const [showQuietToPicker, setShowQuietToPicker] = useState(false);
  const [quietToDate, setQuietToDate] = useState(new Date());

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const [times, qh, lock, backup] = await Promise.all([
        getReminderTimes(),
        getQuietHours(),
        getLockScreenDetails(),
        getBackupReminder(),
      ]);
      if (!cancelled) {
        setReminderTimesState(times);
        setQuietFrom(qh.from);
        setQuietTo(qh.to);
        setLockScreenOn(lock);
        setBackupReminderOn(backup);
        setRemindersOn(times.length > 0);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggleReminders = async (on: boolean) => {
    setRemindersOn(on);
    if (on && reminderTimes.length === 0) {
      setReminderTimesState(DEFAULT_TIMES);
      await setReminderTimes(DEFAULT_TIMES);
    } else if (!on) {
      setReminderTimesState([]);
      await setReminderTimes([]);
    }
  };

  const handleAddTime = async () => {
    setPickerDate(new Date());
    setShowTimePicker(true);
  };

  const handleTimePickerChange = async (_event: any, selectedDate?: Date) => {
    setShowTimePicker(false);
    if (selectedDate) {
      const hours = String(selectedDate.getHours()).padStart(2, '0');
      const minutes = String(selectedDate.getMinutes()).padStart(2, '0');
      const time = `${hours}:${minutes}`;
      if (TIME_REGEX.test(time) && !reminderTimes.includes(time) && reminderTimes.length < MAX_TIMES) {
        const next = [...reminderTimes, time].sort();
        setReminderTimesState(next);
        await setReminderTimes(next);
      }
    }
  };

  const handleQuietFromPickerChange = async (_event: any, selectedDate?: Date) => {
    setShowQuietFromPicker(false);
    if (selectedDate) {
      const hours = String(selectedDate.getHours()).padStart(2, '0');
      const minutes = String(selectedDate.getMinutes()).padStart(2, '0');
      const time = `${hours}:${minutes}`;
      setQuietFrom(time);
      await setQuietHours({ from: time, to: quietTo });
    }
  };

  const handleQuietToPickerChange = async (_event: any, selectedDate?: Date) => {
    setShowQuietToPicker(false);
    if (selectedDate) {
      const hours = String(selectedDate.getHours()).padStart(2, '0');
      const minutes = String(selectedDate.getMinutes()).padStart(2, '0');
      const time = `${hours}:${minutes}`;
      setQuietTo(time);
      await setQuietHours({ from: quietFrom, to: time });
    }
  };

  const handleRemoveTime = async (time: string) => {
    const next = reminderTimes.filter((t) => t !== time);
    setReminderTimesState(next);
    await setReminderTimes(next);
    if (next.length === 0) {
      setRemindersOn(false);
    }
  };

  const handleToggleLockScreen = async (on: boolean) => {
    setLockScreenOn(on);
    await setLockScreenDetails(on);
  };

  const handleToggleBackupReminder = async (on: boolean) => {
    setBackupReminderOn(on);
    await setBackupReminder(on);
  };

  const handleOpenBatterySettings = async () => {
    if (Platform.OS === 'android') {
      try {
        await Linking.openSettings();
      } catch {
        // Ignore: battery settings shortcut is best-effort.
      }
    }
  };

  const quietRowStyle: object = {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  };

  const pillText = {
    color: tokens.text,
    fontSize: typeScale.bodyMd.fontSize,
    lineHeight: typeScale.bodyMd.lineHeight,
  };

  const pillBox = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: tokens.interactive,
    borderColor: tokens.border,
    borderWidth: borderWidth.thick,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    minHeight: layout.minTarget,
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Card>
          <View style={{ gap: spacing.md }}>
          <Text style={{ fontFamily: tokens.fontHeading, fontSize: typeScale.titleMd.fontSize, lineHeight: typeScale.titleMd.lineHeight }}>
            {copy.dailyReminder}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
            <Text style={{ flexShrink: 1 }}>{copy.dailyReminder}</Text>
            <Toggle
              value={remindersOn}
              onValueChange={handleToggleReminders}
              accessibilityLabel={copy.dailyReminder}
            />
          </View>
          {remindersOn && (
            <View style={{ gap: spacing.md }}>
              <Text variant="secondary">{copy.reminderTimes}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                {reminderTimes.map((time) => (
                  <Pressable
                    key={time}
                    onPress={() => handleRemoveTime(time)}
                    accessibilityRole="button"
                    accessibilityLabel={`${time} ${copy.remove}`}
                    style={[pillBox, { paddingVertical: spacing.xs }]}
                  >
                    <Text style={pillText}>{time}</Text>
                    <Text style={[pillText, { marginLeft: spacing.xs }]}>
                      {copy.remove}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Button
                onPress={handleAddTime}
                accessibilityLabel={copy.addTime}
              >
                {copy.addTime}
              </Button>
              {showTimePicker && (
                <DateTimePicker
                  value={pickerDate}
                  mode="time"
                  is24Hour={true}
                  display="default"
                  onChange={handleTimePickerChange}
                />
              )}
              <Text variant="muted">
                {`No reminders from ${formatTime12h(quietFrom || '23:00')} to ${formatTime12h(quietTo || '07:00')}`}
              </Text>
              <View style={quietRowStyle}>
                <Pressable
                  onPress={() => {
                    setQuietFromDate(new Date());
                    setShowQuietFromPicker(true);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Quiet hours from ${quietFrom || '23:00'}`}
                  style={pillBox}
                >
                  <Text style={pillText}>
                    {quietFrom || '23:00'}
                  </Text>
                </Pressable>
                <Text style={pillText}>to</Text>
                <Pressable
                  onPress={() => {
                    setQuietToDate(new Date());
                    setShowQuietToPicker(true);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Quiet hours to ${quietTo || '07:00'}`}
                  style={pillBox}
                >
                  <Text style={pillText}>
                    {quietTo || '07:00'}
                  </Text>
                </Pressable>
              </View>
              {showQuietFromPicker && (
                <DateTimePicker
                  value={quietFromDate}
                  mode="time"
                  is24Hour={true}
                  display="default"
                  onChange={handleQuietFromPickerChange}
                />
              )}
              {showQuietToPicker && (
                <DateTimePicker
                  value={quietToDate}
                  mode="time"
                  is24Hour={true}
                  display="default"
                  onChange={handleQuietToPickerChange}
                />
              )}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
                <Text style={{ flexShrink: 1 }}>{copy.lockScreenDetails}</Text>
                <Toggle
                  value={lockScreenOn}
                  onValueChange={handleToggleLockScreen}
                  accessibilityLabel={copy.lockScreenDetails}
                />
              </View>
              <Text variant="muted">
                {copy.lockScreenDetailsOff}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
                <Text style={{ flexShrink: 1 }}>{copy.backupReminder}</Text>
                <Toggle
                  value={backupReminderOn}
                  onValueChange={handleToggleBackupReminder}
                  accessibilityLabel={copy.backupReminder}
                />
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
                <Text style={{ flexShrink: 1 }}>{copy.limitAlertsAlwaysOn}</Text>
              </View>
              <Button onPress={handleOpenBatterySettings} accessibilityLabel={copy.batterySettings} style={{ minHeight: layout.minTarget }}>
                {copy.batterySettings}
              </Button>
              <Text variant="muted">
                Android lets you block any notification channel in system settings. The app cannot
                prevent that.
              </Text>
            </View>
          )}
          </View>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
