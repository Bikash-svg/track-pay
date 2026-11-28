// Daily log reminders (Step 8.3).
//
// ARCHITECTURE.md §8 (flows) and §9 (channels); EVALS R2, R5, R8, R9.
//
// Only scheduling decisions live here: times come from the pure planner in
// src/domain/notificationPlanner.ts, settings from src/data/settings.ts and
// payments from src/data/payments.tsx. Nothing here stores payment data or
// decides what a payment is.
//
// Reminders are inexact timestamp triggers (no SCHEDULE_EXACT_ALARM), so they
// survive phone restarts and battery saver (R8, R9) with a few minutes of
// drift. The handler is registered explicitly (not at module import) so tests
// can import this file without the native bridge; app/_layout.tsx calls
// registerDailyReminderHandlers() and scheduleDailyReminders().

import notifee, {
  AndroidImportance,
  EventType,
  TriggerType,
} from 'react-native-notify-kit';
import { planDailyReminders } from '../domain/notificationPlanner';
import {
  getReminderTimes,
  getQuietHours,
  getLastReminderTime,
  setLastReminderTime,
  getNoPaymentsTapped,
  setNoPaymentsTapped,
} from '../data/settings';
import { loadPayments } from '../data/payments';

const CHANNEL_ID = 'tp-daily-reminder-channel';
const NOTIFICATION_ID_PREFIX = 'daily-reminder-';

export async function ensureDailyReminderChannel(): Promise<void> {
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: 'Daily log reminders',
    importance: AndroidImportance.DEFAULT,
  });
}

function notificationId(time: Date): string {
  return `${NOTIFICATION_ID_PREFIX}${time.getTime()}`;
}

function parseTimeOfDay(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (match === null) return null;

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;

  return hour * 60 + minute;
}

// Is `minute` inside [from, to)? Mirrors the planner's semantics: start
// inclusive, end exclusive, handles a window that crosses midnight.
function isInQuietHours(minute: number, from: number, to: number): boolean {
  if (from === to) return false;
  if (from < to) return minute >= from && minute < to;
  return minute >= from || minute < to;
}

// "No payments" cancels the rest of today's reminders (R15). The flag and the
// last-scheduling anchor are stored so the skip rule survives a restart.
// `now` is injected (defaults to now) so the function is testable without a
// mocked clock.
export async function scheduleDailyReminders(now: Date = new Date()): Promise<void> {
  await ensureDailyReminderChannel();
  await cancelTodayReminders();

  const times = await getReminderTimes();
  const quietHours = await getQuietHours();
  const lastReminderTime = await getLastReminderTime();
  const noPaymentsTapped = await getNoPaymentsTapped();

  // paymentsLoggedSinceLastReminder: any payment created after the previous
  // reminder scheduling. No previous reminder -> false.
  const payments = await loadPayments();
  const paymentsLoggedSinceLastReminder =
    lastReminderTime !== null &&
    payments.some((p) => p.createdAt >= lastReminderTime);

  const plan = planDailyReminders({
    reminderTimes: times,
    quietHours,
    paymentsLoggedSinceLastReminder,
    noPaymentsTappedSinceLastReminder: noPaymentsTapped,
    now,
  });

  for (const time of plan.nextReminderTimes) {
    await notifee.createTriggerNotification(
      {
        id: notificationId(time),
        title: 'Did you make any payments today?',
        body: 'Add screenshots or tap No payments',
        data: { originalTime: time.getTime() },
        android: {
          channelId: CHANNEL_ID,
          actions: [
            {
              pressAction: { id: 'add_screenshots', launchActivity: 'default' },
              title: 'Add screenshots',
            },
            { pressAction: { id: 'no_payments' }, title: 'No payments' },
            { pressAction: { id: 'snooze' }, title: 'Snooze 1 hour' },
          ],
        },
      },
      { type: TriggerType.TIMESTAMP, timestamp: time.getTime() },
    );
  }

  // Advance the "previous reminder" anchor so a single logged payment or a
  // single No-payments tap does not silence reminders forever.
  await setLastReminderTime(now.getTime());
  await setNoPaymentsTapped(false);
}

// Cancels every scheduled daily-reminder trigger notification. Receipt
// notifications (posted via displayNotification) are never touched.
export async function cancelTodayReminders(): Promise<void> {
  const scheduled = await notifee.getTriggerNotifications();
  for (const item of scheduled) {
    const id = item.notification.id;
    if (typeof id === 'string' && id.startsWith(NOTIFICATION_ID_PREFIX)) {
      await notifee.cancelNotification(id);
    }
  }
}

// Snoozes a reminder by one hour, unless the snooze time falls in quiet hours.
export async function snoozeReminder(originalTimeMs: number, now: Date = new Date()): Promise<void> {
  const quietHours = await getQuietHours();
  const from = parseTimeOfDay(quietHours.from);
  const to = parseTimeOfDay(quietHours.to);

  const snoozeTime = new Date(originalTimeMs + 60 * 60 * 1000);
  if (snoozeTime.getTime() <= now.getTime()) return;

  const snoozeMinute = snoozeTime.getHours() * 60 + snoozeTime.getMinutes();
  if (from !== null && to !== null && isInQuietHours(snoozeMinute, from, to)) {
    return;
  }

  await ensureDailyReminderChannel();
  await notifee.createTriggerNotification(
    {
      id: notificationId(snoozeTime),
      title: 'Did you make any payments today?',
      body: 'Add screenshots or tap No payments',
      data: { originalTime: snoozeTime.getTime() },
      android: {
        channelId: CHANNEL_ID,
        actions: [
          {
            pressAction: { id: 'add_screenshots', launchActivity: 'default' },
            title: 'Add screenshots',
          },
          { pressAction: { id: 'no_payments' }, title: 'No payments' },
          { pressAction: { id: 'snooze' }, title: 'Snooze 1 hour' },
        ],
      },
    },
    { type: TriggerType.TIMESTAMP, timestamp: snoozeTime.getTime() },
  );
}

let registered = false;

// Registered once by app/_layout.tsx. Runs in the background JS context, so it
// must exist before any action arrives — including when the app is swiped away.
export function registerDailyReminderHandlers(): void {
  if (registered) return;
  registered = true;

  notifee.onBackgroundEvent(async (event) => {
    if (event.type !== EventType.ACTION_PRESS) return;
    await handleActionPress(event.detail.pressAction?.id, event.detail.notification);
  });

  notifee.onForegroundEvent((event) => {
    if (event.type !== EventType.ACTION_PRESS) return;
    void handleActionPress(event.detail.pressAction?.id, event.detail.notification);
  });
}

function originalTimeMsFrom(notification: { data?: unknown } | undefined): number | null {
  const raw = notification?.data;
  if (raw === undefined || raw === null || typeof raw !== 'object') return null;
  const value = Number((raw as { originalTime?: unknown }).originalTime);
  return Number.isFinite(value) ? value : null;
}

async function handleActionPress(
  actionId: string | undefined,
  notification: { data?: unknown } | undefined
): Promise<void> {
  if (actionId === 'no_payments') {
    // Dismiss this notification and cancel the rest of today's reminders.
    await setNoPaymentsTapped(true);
    await cancelTodayReminders();
    return;
  }

  if (actionId === 'snooze') {
    const originalTimeMs = originalTimeMsFrom(notification);
    if (originalTimeMs !== null) {
      await snoozeReminder(originalTimeMs);
    }
    return;
  }

  // add_screenshots (and anything unknown): open the app; the gallery picker
  // is launched from the UI layer. Nothing to do here.
}
