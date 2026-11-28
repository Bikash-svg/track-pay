// Notification planner: pure decisions only.
//
// ARCHITECTURE.md §8 (flows) and §9 (channels); EVALS R3, R4, R14.
//
// Nothing here schedules, posts or reads storage. The caller passes `now`
// in and turns the result into notifications (Phase 8.3 to 8.5). That keeps
// this file testable without a clock, a phone or the notification library.
//
// Time rules:
//   - Reminder times and quiet hours are "HH:MM" strings, parsed to minutes
//     since midnight. Malformed strings never become reminders.
//   - Quiet hours include the start minute and exclude the end minute, so
//     23:00 to 07:00 skips 23:00 but lets 07:00 through. A window whose
//     start and end match is empty, not the whole day.
//   - A time inside quiet hours is skipped, never moved (R3).
//   - A new month is a clean slate for limit alerts (R13). The stored month
//     is the calendar month, 1 to 12, so 0 can mean "never fired".

// Converts "HH:MM" to minutes since midnight. Returns null when the value is
// not a valid 24-hour time, so a bad setting cannot become a notification.
function parseTimeOfDay(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (match === null) return null;

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;

  return hour * 60 + minute;
}

// Is `minute` inside [from, to)? Handles a window that crosses midnight.
function isInQuietHours(minute: number, from: number, to: number): boolean {
  if (from === to) return false;
  if (from < to) return minute >= from && minute < to;
  return minute >= from || minute < to;
}

export interface ReminderTime {
  hour: number;
  minute: number;
}

export interface PlannerInput {
  reminderTimes: string[]; // "HH:MM" format
  quietHours: { from: string; to: string }; // "HH:MM"
  paymentsLoggedSinceLastReminder: boolean;
  noPaymentsTappedSinceLastReminder: boolean;
  now: Date;
}

export interface PlannerOutput {
  nextReminderTimes: Date[]; // upcoming reminder times (today, after now, not in quiet hours)
  skipped: number; // count of skipped reminders
}

// Today's remaining daily log reminders, oldest first.
//
// `skipped` counts only the times that were still ahead of `now` and were
// dropped by a rule: the payment/No payments flag, or quiet hours. Times that
// already passed today are neither upcoming nor skipped.
export function planDailyReminders(input: PlannerInput): PlannerOutput {
  const skipAll = input.paymentsLoggedSinceLastReminder || input.noPaymentsTappedSinceLastReminder;
  const quietFrom = parseTimeOfDay(input.quietHours.from);
  const quietTo = parseTimeOfDay(input.quietHours.to);

  const nextReminderTimes: Date[] = [];
  let skipped = 0;

  for (const raw of input.reminderTimes) {
    const minute = parseTimeOfDay(raw);
    if (minute === null) continue;

    const at = new Date(input.now);
    at.setHours(Math.floor(minute / 60), minute % 60, 0, 0);
    if (at.getTime() <= input.now.getTime()) continue;

    if (skipAll) {
      skipped += 1;
      continue;
    }

    if (quietFrom !== null && quietTo !== null && isInQuietHours(minute, quietFrom, quietTo)) {
      skipped += 1;
      continue;
    }

    nextReminderTimes.push(at);
  }

  nextReminderTimes.sort((a, b) => a.getTime() - b.getTime());

  return { nextReminderTimes, skipped };
}

export interface LimitAlertInput {
  spent: number; // paise
  limit: number | null; // paise or null
  alertsFired: { month: number; eighty: boolean; hundred: boolean };
  now: Date;
}

export interface LimitAlertOutput {
  fire80: boolean;
  fire100: boolean;
  updatedAlertsFired: { month: number; eighty: boolean; hundred: boolean };
}

// Which limit alerts a saved payment should trigger (R13).
//
// Thresholds are 80% and 100%, each once per calendar month, and only when a
// limit is set. A month change clears both flags before deciding. Editing or
// deleting a payment is not this function's business: it only moves forward.
export function planLimitAlerts(input: LimitAlertInput): LimitAlertOutput {
  const month = input.now.getMonth() + 1; // 1 = January
  const sameMonth = input.alertsFired.month === month;
  const eightyAlreadyFired = sameMonth && input.alertsFired.eighty;
  const hundredAlreadyFired = sameMonth && input.alertsFired.hundred;

  if (input.limit === null || input.limit <= 0) {
    return {
      fire80: false,
      fire100: false,
      updatedAlertsFired: { month, eighty: eightyAlreadyFired, hundred: hundredAlreadyFired },
    };
  }

  const percentUsed = Math.floor((input.spent / input.limit) * 100);
  const fire80 = percentUsed >= 80 && !eightyAlreadyFired;
  const fire100 = percentUsed >= 100 && !hundredAlreadyFired;

  return {
    fire80,
    fire100,
    updatedAlertsFired: {
      month,
      eighty: eightyAlreadyFired || fire80,
      hundred: hundredAlreadyFired || fire100,
    },
  };
}

export interface BackupReminderInput {
  backupReminderEnabled: boolean;
  lastExportTime: number | null; // epoch ms
  now: Date;
}

export interface BackupReminderOutput {
  shouldFire: boolean;
  fireAt: Date | null; // 1st of month at 10:00, or null
}

// The monthly backup nudge (R14): only on the 1st, only when switched on, and
// only when nothing has been exported since the 1st started.
export function planBackupReminder(input: BackupReminderInput): BackupReminderOutput {
  if (!input.backupReminderEnabled) return { shouldFire: false, fireAt: null };

  const now = input.now;
  if (now.getDate() !== 1) return { shouldFire: false, fireAt: null };

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  if (input.lastExportTime !== null && input.lastExportTime >= startOfMonth) {
    return { shouldFire: false, fireAt: null };
  }

  return {
    shouldFire: true,
    fireAt: new Date(now.getFullYear(), now.getMonth(), 1, 10, 0, 0, 0),
  };
}
