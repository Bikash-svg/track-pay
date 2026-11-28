import {
  remindTomorrow,
  registerBackupReminderHandlers,
  scheduleBackupReminder,
} from '../backupReminder';

jest.mock('react-native-notify-kit', () => {
  const createdChannels: Array<{ id: string; name: string; importance: number }> = [];
  const triggered: Array<{
    id: string;
    trigger: { type: string; timestamp: number };
    android?: { channelId?: string; actions?: Array<any> };
  }> = [];
  let backgroundObserver: ((event: any) => Promise<void>) | null = null;

  return {
    __esModule: true,
    default: {
      createChannel: jest.fn((channel: any) => {
        createdChannels.push(channel);
        return Promise.resolve(undefined);
      }),
      createTriggerNotification: jest.fn((n: any, trigger: any) => {
        triggered.push({ id: n.id, trigger, android: n.android });
        return Promise.resolve(n.id);
      }),
      onBackgroundEvent: jest.fn((observer: any) => {
        backgroundObserver = observer;
      }),
      onForegroundEvent: jest.fn(),
      __testOnly: {
        createdChannels,
        triggered,
        backgroundObserver: () => backgroundObserver,
      },
    },
    AndroidImportance: { DEFAULT: 3, HIGH: 4 },
    EventType: { ACTION_PRESS: 2, PRESS: 1 },
    TriggerType: { TIMESTAMP: 'TIMESTAMP' },
  };
});

jest.mock('../../data/settings', () => ({
  getBackupReminder: jest.fn(),
  getLastExport: jest.fn(),
}));

import notifee from 'react-native-notify-kit';
import { getBackupReminder, getLastExport } from '../../data/settings';

const mockNotifee = notifee as any;
const mockGetBackupReminder = getBackupReminder as jest.Mock;
const mockGetLastExport = getLastExport as jest.Mock;

const { createdChannels, triggered, backgroundObserver } = mockNotifee.__testOnly;

const FIRST_OF_NOV_8 = new Date(2026, 10, 1, 8, 0); // 1 Nov 2026, 08:00
const FIRST_OF_NOV_10 = new Date(2026, 10, 1, 10, 0); // 1 Nov 2026, 10:00
const SECOND_OF_NOV = new Date(2026, 10, 2, 8, 0); // 2 Nov 2026, 08:00

function triggeredIds() {
  return triggered.map((t: any) => t.id);
}

describe('scheduleBackupReminder', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    triggered.length = 0;
    createdChannels.length = 0;
  });

  it('fires on the 1st at 10:00 when not exported this month', async () => {
    mockGetBackupReminder.mockResolvedValue(true);
    mockGetLastExport.mockResolvedValue(null);

    await scheduleBackupReminder(FIRST_OF_NOV_8);

    expect(mockNotifee.createChannel).toHaveBeenCalledWith({
      id: 'tp-backup-reminder-channel',
      name: 'Backup reminders',
      importance: 3,
    });

    expect(triggeredIds()).toEqual(['backup-reminder']);
    expect(triggered[0].trigger.timestamp).toBe(FIRST_OF_NOV_10.getTime());
    expect(triggered[0].android?.channelId).toBe('tp-backup-reminder-channel');
    expect(triggered[0].android?.actions.map((a: any) => a.pressAction.id)).toEqual([
      'export_now',
      'remind_tomorrow',
    ]);
  });

  it('does not fire if already exported this month', async () => {
    mockGetBackupReminder.mockResolvedValue(true);
    // Exported earlier today on the 1st.
    mockGetLastExport.mockResolvedValue(new Date(2026, 10, 1, 3, 0).getTime());

    await scheduleBackupReminder(FIRST_OF_NOV_8);

    expect(triggeredIds()).toEqual([]);
  });

  it('does not fire when the reminder is switched off', async () => {
    mockGetBackupReminder.mockResolvedValue(false);
    mockGetLastExport.mockResolvedValue(null);

    await scheduleBackupReminder(FIRST_OF_NOV_8);

    expect(triggeredIds()).toEqual([]);
  });

  it('does not fire on any day other than the 1st', async () => {
    mockGetBackupReminder.mockResolvedValue(true);
    mockGetLastExport.mockResolvedValue(null);

    await scheduleBackupReminder(SECOND_OF_NOV);

    expect(triggeredIds()).toEqual([]);
  });

  it('fires when the last export was in an earlier month', async () => {
    mockGetBackupReminder.mockResolvedValue(true);
    // Exported on 31 Oct (previous month).
    mockGetLastExport.mockResolvedValue(new Date(2026, 9, 31, 23, 59).getTime());

    await scheduleBackupReminder(FIRST_OF_NOV_8);

    expect(triggeredIds()).toEqual(['backup-reminder']);
    expect(triggered[0].trigger.timestamp).toBe(FIRST_OF_NOV_10.getTime());
  });
});

describe('remindTomorrow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    triggered.length = 0;
  });

  it('posts a trigger for next day at 10:00', async () => {
    const now = new Date(2026, 10, 15, 9, 0); // 15 Nov 2026, 09:00
    const tomorrow10 = new Date(2026, 10, 16, 10, 0); // 16 Nov 2026, 10:00

    await remindTomorrow(now);

    expect(triggeredIds()).toEqual(['backup-reminder']);
    expect(triggered[0].trigger.timestamp).toBe(tomorrow10.getTime());
  });
});

describe('background handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    triggered.length = 0;
    registerBackupReminderHandlers();
  });

  it('export_now does nothing in the background (opens the app)', async () => {
    const onBackgroundEvent = backgroundObserver!();
    await onBackgroundEvent({
      type: 2, // ACTION_PRESS
      detail: { pressAction: { id: 'export_now' }, notification: { id: 'backup-reminder' } },
    });

    expect(triggeredIds()).toEqual([]);
  });

  it('remind_tomorrow creates a trigger for next day at 10:00', async () => {
    const onBackgroundEvent = backgroundObserver!();
    const before = Date.now();

    await onBackgroundEvent({
      type: 2,
      detail: {
        pressAction: { id: 'remind_tomorrow' },
        notification: { id: 'backup-reminder' },
      },
    });

    expect(triggeredIds()).toEqual(['backup-reminder']);
    const ts = triggered[0].trigger.timestamp;
    // Tomorrow at 10:00, local time — always in the future from `before`.
    expect(ts).toBeGreaterThan(before);
    const tomorrow10 = new Date();
    tomorrow10.setDate(tomorrow10.getDate() + 1);
    tomorrow10.setHours(10, 0, 0, 0);
    expect(Math.abs(ts - tomorrow10.getTime())).toBeLessThan(2 * 60 * 60 * 1000);
  });
});
