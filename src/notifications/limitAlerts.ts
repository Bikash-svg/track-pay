// Limit alerts (Step 8.4).
//
// ARCHITECTURE.md §8 (flows) and §9 (channels); EVALS R13.
//
// After a payment is saved, if a limit is set and percent used has reached
// 80% or 100% and that threshold has not fired this month, one notification
// is posted and recorded in `limitAlertsFired`. A new month starts clean.
// Editing or deleting a payment never re-fires or un-fires a threshold.
//
// Tap opens the app (Analytics). There are no action buttons on this channel,
// so the handler only exists for symmetry with the other notification modules
// and does nothing on press.

import notifee, { AndroidImportance, EventType } from 'react-native-notify-kit';
import { planLimitAlerts } from '../domain/notificationPlanner';
import {
  getLimit,
  getLimitAlertsFired,
  setLimitAlertsFired,
} from '../data/settings';

const CHANNEL_ID = 'tp-limit-alerts-channel';
const CHANNEL_NAME = 'Limit alerts';

function monthName(date: Date): string {
  return date.toLocaleDateString('en-IN', { month: 'long' });
}

function formatRupees(paise: number): string {
  const rupees = Math.round(paise / 100);
  return `₹${rupees.toLocaleString('en-IN')}`;
}

export async function ensureLimitAlertsChannel(): Promise<void> {
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: CHANNEL_NAME,
    importance: AndroidImportance.HIGH,
  });
}

// Posts a single limit-alert notification. `percentUsed` is 80 or 100; the
// caller decides which thresholds to fire via planLimitAlerts.
export async function postLimitAlert(percentUsed: number, limitPaise: number): Promise<void> {
  await ensureLimitAlertsChannel();

  const now = new Date();
  const spent = Math.floor((percentUsed / 100) * limitPaise);

  let title: string;
  let body: string;
  if (percentUsed >= 100) {
    title = 'Monthly limit reached';
    body = `You have spent ${formatRupees(spent)} of ${formatRupees(limitPaise)} in ${monthName(now)}.`;
  } else {
    title = '80% of your limit used';
    body = `${formatRupees(spent)} of ${formatRupees(limitPaise)} spent in ${monthName(now)}.`;
  }

  await notifee.displayNotification({
    id: `limit-alert-${percentUsed}-${now.getMonth()}`,
    title,
    body,
    android: {
      channelId: CHANNEL_ID,
    },
  });
}

// Reads the limit and the alerts-fired state, runs the planner, posts any
// alerts due, and persists the updated state. Call this after each saved
// payment. Safe to call when no limit is set — it does nothing.
export async function handleLimitAlerts(
  spent: number,
  now: Date = new Date(),
): Promise<void> {
  const limit = await getLimit();
  const alertsFired = await getLimitAlertsFired();

  const result = planLimitAlerts({ spent, limit, alertsFired, now });

  if (result.fire80) {
    await postLimitAlert(80, limit!);
  }
  if (result.fire100) {
    await postLimitAlert(100, limit!);
  }

  await setLimitAlertsFired(result.updatedAlertsFired);
}

let registered = false;

export function registerLimitAlertHandlers(): void {
  if (registered) return;
  registered = true;

  notifee.onBackgroundEvent(async (event) => {
    if (event.type !== EventType.ACTION_PRESS) return;
    // Limit alerts have no action buttons; a body tap opens the app. Nothing
    // to do in the background.
  });

  notifee.onForegroundEvent((event) => {
    if (event.type !== EventType.ACTION_PRESS) return;
    // Same: body tap opens the app.
  });
}
