// Backup reminder (Step 8.5).
//
// ARCHITECTURE.md §8 (flows) and §9 (channels); EVALS R14.
//
// On the 1st of each month at 10:00, if the backup reminder is on and no
// export has happened since the 1st, a notification says to export the
// previous month's spend data. "Export now" opens the export choices (app
// opens via launchActivity). "Remind me tomorrow" posts it once more the next
// day at 10:00. Skipped when already exported that month or switched off.
//
// `now` is injected (defaults to now) so the function is testable without a
// mocked clock.

import notifee, { AndroidImportance, EventType, TriggerType } from 'react-native-notify-kit';
import { planBackupReminder } from '../domain/notificationPlanner';
import { getBackupReminder, getLastExport } from '../data/settings';

const CHANNEL_ID = 'tp-backup-reminder-channel';
const NOTIFICATION_ID = 'backup-reminder';

export async function ensureBackupReminderChannel(): Promise<void> {
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: 'Backup reminders',
    importance: AndroidImportance.DEFAULT,
  });
}

export async function scheduleBackupReminder(now: Date = new Date()): Promise<void> {
  await ensureBackupReminderChannel();

  const enabled = await getBackupReminder();
  const lastExport = await getLastExport();

  const plan = planBackupReminder({
    backupReminderEnabled: enabled,
    lastExportTime: lastExport,
    now,
  });

  if (!plan.shouldFire || !plan.fireAt) return;

  await notifee.createTriggerNotification(
    {
      id: NOTIFICATION_ID,
      title: 'Time to back up your data',
      body: "Export last month's spend data.",
      android: {
        channelId: CHANNEL_ID,
        actions: [
          { pressAction: { id: 'export_now', launchActivity: 'default' }, title: 'Export now' },
          { pressAction: { id: 'remind_tomorrow' }, title: 'Remind me tomorrow' },
        ],
      },
    },
    { type: TriggerType.TIMESTAMP, timestamp: plan.fireAt.getTime() },
  );
}

// Posts the backup reminder once more the next day at 10:00, as requested by
// the user ("Remind me tomorrow"). `now` is injected for testing.
export async function remindTomorrow(now: Date = new Date()): Promise<void> {
  await ensureBackupReminderChannel();

  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);

  await notifee.createTriggerNotification(
    {
      id: NOTIFICATION_ID,
      title: 'Time to back up your data',
      body: "Export last month's spend data.",
      android: {
        channelId: CHANNEL_ID,
        actions: [
          { pressAction: { id: 'export_now', launchActivity: 'default' }, title: 'Export now' },
          { pressAction: { id: 'remind_tomorrow' }, title: 'Remind me tomorrow' },
        ],
      },
    },
    { type: TriggerType.TIMESTAMP, timestamp: tomorrow.getTime() },
  );
}

let registered = false;

export function registerBackupReminderHandlers(): void {
  if (registered) return;
  registered = true;

  notifee.onBackgroundEvent(async (event) => {
    if (event.type !== EventType.ACTION_PRESS) return;
    const id = event.detail.pressAction?.id;

    if (id === 'remind_tomorrow') {
      await remindTomorrow();
      return;
    }

    // export_now (and anything unknown): open the app to the export choices.
    // Nothing to do in the background.
  });

  notifee.onForegroundEvent((event) => {
    if (event.type !== EventType.ACTION_PRESS) return;
    const id = event.detail.pressAction?.id;

    if (id === 'remind_tomorrow') {
      void remindTomorrow();
    }
  });
}
