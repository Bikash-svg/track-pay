import {
  cancelTodayReminders,
  registerDailyReminderHandlers,
  scheduleDailyReminders,
  snoozeReminder,
} from '../dailyReminders';

jest.mock('react-native-notify-kit', () => {
  const triggered: Array<{
    id: string;
    trigger: { type: string; timestamp: number };
    android?: { channelId?: string };
  }> = [];
  const cancelled: string[] = [];
  const triggerNotifications: Array<{ notification: { id: string } }> = [];
  let backgroundObserver: ((event: any) => Promise<void>) | null = null;

  return {
    __esModule: true,
    default: {
      createChannel: jest.fn(() => Promise.resolve(undefined)),
      createTriggerNotification: jest.fn((n: any, trigger: any) => {
        triggered.push({ id: n.id, trigger, android: n.android });
        return Promise.resolve(n.id);
      }),
      cancelNotification: jest.fn((id: string) => {
        cancelled.push(id);
        return Promise.resolve(undefined);
      }),
      getTriggerNotifications: jest.fn(() => Promise.resolve(triggerNotifications)),
      onBackgroundEvent: jest.fn((observer: any) => {
        backgroundObserver = observer;
      }),
      onForegroundEvent: jest.fn(),
      __testOnly: {
        triggered,
        cancelled,
        triggerNotifications,
        backgroundObserver: () => backgroundObserver,
      },
    },
    AndroidImportance: { DEFAULT: 3, HIGH: 4 },
    EventType: { ACTION_PRESS: 2, PRESS: 1 },
    TriggerType: { TIMESTAMP: 'TIMESTAMP' },
  };
});

jest.mock('../../data/settings', () => ({
  getReminderTimes: jest.fn(),
  getQuietHours: jest.fn(),
  getLastReminderTime: jest.fn(),
  setLastReminderTime: jest.fn(),
  getNoPaymentsTapped: jest.fn(),
  setNoPaymentsTapped: jest.fn(),
}));

jest.mock('../../data/payments', () => ({
  loadPayments: jest.fn(),
}));

import notifee from 'react-native-notify-kit';
import {
  getReminderTimes,
  getQuietHours,
  getLastReminderTime,
  setLastReminderTime,
  getNoPaymentsTapped,
  setNoPaymentsTapped,
} from '../../data/settings';
import { loadPayments } from '../../data/payments';

const mockNotifee = notifee as any;
const mockGetReminderTimes = getReminderTimes as jest.Mock;
const mockGetQuietHours = getQuietHours as jest.Mock;
const mockGetLastReminderTime = getLastReminderTime as jest.Mock;
const mockSetLastReminderTime = setLastReminderTime as jest.Mock;
const mockGetNoPaymentsTapped = getNoPaymentsTapped as jest.Mock;
const mockSetNoPaymentsTapped = setNoPaymentsTapped as jest.Mock;
const mockLoadPayments = loadPayments as jest.Mock;

const { triggered, cancelled, triggerNotifications, backgroundObserver } =
  mockNotifee.__testOnly;

const DEFAULT_TIMES = ['10:00', '14:00', '18:00', '21:00'];
const DEFAULT_QUIET_HOURS = { from: '23:00', to: '07:00' };

function defaultSettings() {
  mockGetReminderTimes.mockResolvedValue(DEFAULT_TIMES);
  mockGetQuietHours.mockResolvedValue(DEFAULT_QUIET_HOURS);
  mockGetLastReminderTime.mockResolvedValue(null);
  mockGetNoPaymentsTapped.mockResolvedValue(false);
}

function triggerIds(): string[] {
  return triggered.map((t: any) => t.id);
}

const NINE = new Date(2026, 10, 28, 9, 0);
const TEN = new Date(2026, 10, 28, 10, 0);
const FOURTEEN = new Date(2026, 10, 28, 14, 0);
const EIGHTEEN = new Date(2026, 10, 28, 18, 0);
const TWENTY_ONE = new Date(2026, 10, 28, 21, 0);
const TWENTY_TWO_THIRTY = new Date(2026, 10, 28, 22, 30);

describe('scheduleDailyReminders', () => {
  beforeEach(() => {
    defaultSettings();
    mockLoadPayments.mockResolvedValue([]);
    triggered.length = 0;
    cancelled.length = 0;
    triggerNotifications.length = 0;
  });

  it('creates a trigger notification for each upcoming time on the daily-reminder channel', async () => {
    await scheduleDailyReminders(NINE);

    expect(mockNotifee.createChannel).toHaveBeenCalledWith({
      id: 'tp-daily-reminder-channel',
      name: 'Daily log reminders',
      importance: 3,
    });

    expect(triggerIds()).toEqual([
      `daily-reminder-${TEN.getTime()}`,
      `daily-reminder-${FOURTEEN.getTime()}`,
      `daily-reminder-${EIGHTEEN.getTime()}`,
      `daily-reminder-${TWENTY_ONE.getTime()}`,
    ]);
    expect(triggered.length).toBe(4);
    expect(triggered.every((t: any) => t.android?.channelId === 'tp-daily-reminder-channel')).toBe(true);
    expect(mockSetLastReminderTime).toHaveBeenCalledWith(NINE.getTime());
    expect(mockSetNoPaymentsTapped).toHaveBeenCalledWith(false);
  });

  it('schedules nothing when every time has passed or is in quiet hours', async () => {
    await scheduleDailyReminders(TWENTY_TWO_THIRTY);

    expect(triggerIds()).toEqual([]);
  });

  it('skips all when a payment was logged since the previous reminder', async () => {
    mockGetLastReminderTime.mockResolvedValue(NINE.getTime() - 60 * 60 * 1000); // 1 hour ago
    mockLoadPayments.mockResolvedValue([
      { id: 'p1', createdAt: NINE.getTime() - 30 * 60 * 1000 }, // after the last reminder
    ]);

    await scheduleDailyReminders(NINE);

    expect(triggerIds()).toEqual([]);
    expect(mockSetLastReminderTime).toHaveBeenCalledWith(NINE.getTime());
  });

  it('does not treat old payments as logged since the previous reminder', async () => {
    mockGetLastReminderTime.mockResolvedValue(NINE.getTime() - 60 * 60 * 1000); // 1 hour ago
    mockLoadPayments.mockResolvedValue([
      { id: 'p1', createdAt: NINE.getTime() - 90 * 60 * 1000 }, // before the last reminder
    ]);

    await scheduleDailyReminders(NINE);

    expect(triggerIds()).toEqual([
      `daily-reminder-${TEN.getTime()}`,
      `daily-reminder-${FOURTEEN.getTime()}`,
      `daily-reminder-${EIGHTEEN.getTime()}`,
      `daily-reminder-${TWENTY_ONE.getTime()}`,
    ]);
  });

  it('skips all when No payments was tapped since the previous reminder', async () => {
    mockGetNoPaymentsTapped.mockResolvedValue(true);

    await scheduleDailyReminders(NINE);

    expect(triggerIds()).toEqual([]);
  });
});

describe('cancelTodayReminders', () => {
  beforeEach(() => {
    cancelled.length = 0;
    triggered.length = 0;
    triggerNotifications.length = 0;
  });

  it('cancels only daily-reminder trigger notifications', async () => {
    triggerNotifications.push(
      { notification: { id: 'daily-reminder-1' } },
      { notification: { id: 'daily-reminder-2' } },
      { notification: { id: 'receipt-pay-1' } } // not a daily reminder — must not be cancelled
    );

    await cancelTodayReminders();

    expect(cancelled).toEqual(['daily-reminder-1', 'daily-reminder-2']);
    expect(mockNotifee.cancelNotification).toHaveBeenCalledTimes(2);
  });
});

describe('snoozeReminder', () => {
  beforeEach(() => {
    defaultSettings();
    triggered.length = 0;
    cancelled.length = 0;
    triggerNotifications.length = 0;
  });

  it('creates a new notification 1 hour after the original time', async () => {
    const originalTimeMs = TEN.getTime(); // 10:00
    const now = new Date(2026, 10, 28, 10, 30); // 10:30, so 11:00 is in the future

    await snoozeReminder(originalTimeMs, now);

    expect(triggered.length).toBe(1);
    expect(triggered[0].id).toBe(`daily-reminder-${originalTimeMs + 60 * 60 * 1000}`); // 11:00
    expect(triggered[0].trigger.timestamp).toBe(originalTimeMs + 60 * 60 * 1000);
  });

  it('does not post when the snooze time falls in quiet hours', async () => {
    // 22:30 + 1 hour = 23:30, inside quiet hours 23:00-07:00
    const originalTimeMs = TWENTY_TWO_THIRTY.getTime();
    const now = TWENTY_TWO_THIRTY; // 22:30, so 23:30 is in the future but quiet

    await snoozeReminder(originalTimeMs, now);

    expect(triggered.length).toBe(0);
  });
});

describe('background handler (app closed)', () => {
  beforeEach(() => {
    defaultSettings();
    mockLoadPayments.mockResolvedValue([]);
    jest.clearAllMocks();
    cancelled.length = 0;
    triggered.length = 0;
    registerDailyReminderHandlers();
  });

  function fireAction(actionId: string, originalTimeMs?: number) {
    const onBackgroundEvent = backgroundObserver!();
    return onBackgroundEvent({
      type: 2, // ACTION_PRESS
      detail: {
        pressAction: { id: actionId },
        notification:
          originalTimeMs === undefined
            ? { id: 'daily-reminder-1' }
            : { data: { originalTime: originalTimeMs } },
      },
    });
  }

  it('no_payments sets the flag and cancels today\'s reminders', async () => {
    triggerNotifications.push({ notification: { id: 'daily-reminder-1' } });

    await fireAction('no_payments');

    expect(mockSetNoPaymentsTapped).toHaveBeenCalledWith(true);
    expect(cancelled).toContain('daily-reminder-1');
  });

  it('snooze creates a snooze notification 1 hour later', async () => {
    // An empty quiet-hours window means the snooze is never blocked by quiet
    // hours, so the result depends only on the original time + 1 hour.
    mockGetQuietHours.mockResolvedValue({ from: '23:00', to: '23:00' });
    const originalTimeMs = Date.now() - 1000; // 1 second ago, so snooze is in the future

    await fireAction('snooze', originalTimeMs);

    expect(triggered.length).toBe(1);
    expect(triggered[0].trigger.timestamp).toBe(originalTimeMs + 60 * 60 * 1000);
  });

  it('add_screenshots does nothing in the background (opens the app)', async () => {
    await fireAction('add_screenshots');

    expect(triggered.length).toBe(0);
    expect(cancelled).toEqual([]);
  });

  it('ignores unknown action ids', async () => {
    await fireAction('not_a_real_action');

    expect(triggered.length).toBe(0);
    expect(cancelled).toEqual([]);
    expect(mockSetNoPaymentsTapped).not.toHaveBeenCalled();
  });
});
