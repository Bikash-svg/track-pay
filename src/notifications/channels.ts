// Notification channels (Step 8.6).
//
// Single source of truth for all four notification channels, shared by every
// notification module so IDs and importance levels stay in sync.
//
// ARCHITECTURE.md §9 (channels); GUARDRAILS.md §2.5 and §4 (lock-screen
// privacy; Android lets the user block any channel).

import notifee, { AndroidImportance } from 'react-native-notify-kit';

export const CHANNELS = {
  receipt: {
    id: 'tp-receipt-channel',
    name: 'Receipt confirmations',
    importance: AndroidImportance.HIGH,
  },
  dailyReminder: {
    id: 'tp-daily-reminder-channel',
    name: 'Daily log reminders',
    importance: AndroidImportance.DEFAULT,
  },
  limitAlert: {
    id: 'tp-limit-alerts-channel',
    name: 'Limit alerts',
    importance: AndroidImportance.HIGH,
  },
  backupReminder: {
    id: 'tp-backup-reminder-channel',
    name: 'Backup reminders',
    importance: AndroidImportance.DEFAULT,
  },
} as const;

// Creates every channel the app uses. Idempotent: re-creating an existing
// channel is a no-op on Android.
export async function ensureAllChannels(): Promise<void> {
  for (const ch of Object.values(CHANNELS)) {
    await notifee.createChannel({
      id: ch.id,
      name: ch.name,
      importance: ch.importance,
    });
  }
}
