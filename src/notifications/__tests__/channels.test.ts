import { CHANNELS, ensureAllChannels } from '../channels';

jest.mock('react-native-notify-kit', () => {
  const created: Array<{ id: string; name: string; importance: number }> = [];
  return {
    __esModule: true,
    default: {
      createChannel: jest.fn((channel: any) => {
        created.push(channel);
        return Promise.resolve(undefined);
      }),
    },
    AndroidImportance: { DEFAULT: 3, HIGH: 4 },
  };
});

import notifee from 'react-native-notify-kit';

const mockNotifee = notifee as any;

describe('channels', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('defines four channels with expected IDs', () => {
    expect(CHANNELS.receipt.id).toBe('tp-receipt-channel');
    expect(CHANNELS.dailyReminder.id).toBe('tp-daily-reminder-channel');
    expect(CHANNELS.limitAlert.id).toBe('tp-limit-alerts-channel');
    expect(CHANNELS.backupReminder.id).toBe('tp-backup-reminder-channel');
  });

  it('sets correct importance levels', () => {
    expect(CHANNELS.receipt.importance).toBe(4); // HIGH
    expect(CHANNELS.limitAlert.importance).toBe(4); // HIGH
    expect(CHANNELS.dailyReminder.importance).toBe(3); // DEFAULT
    expect(CHANNELS.backupReminder.importance).toBe(3); // DEFAULT
  });

  it('ensureAllChannels creates all four channels once each', async () => {
    await ensureAllChannels();

    expect(mockNotifee.createChannel).toHaveBeenCalledTimes(4);
    const ids = mockNotifee.createChannel.mock.calls.map((c: any) => c[0].id);
    expect(ids).toEqual([
      'tp-receipt-channel',
      'tp-daily-reminder-channel',
      'tp-limit-alerts-channel',
      'tp-backup-reminder-channel',
    ]);
    const names = mockNotifee.createChannel.mock.calls.map((c: any) => c[0].name);
    expect(names).toEqual([
      'Receipt confirmations',
      'Daily log reminders',
      'Limit alerts',
      'Backup reminders',
    ]);
  });
});
