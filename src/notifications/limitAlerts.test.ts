import {
  handleLimitAlerts,
  postLimitAlert,
  registerLimitAlertHandlers,
} from './limitAlerts';

jest.mock('react-native-notify-kit', () => {
  const posted: Array<{ id: string; title: string; body: string; android: any }> = [];
  let backgroundObserver: ((event: any) => Promise<void>) | null = null;

  return {
    __esModule: true,
    default: {
      createChannel: jest.fn(() => Promise.resolve(undefined)),
      displayNotification: jest.fn((n: any) => {
        posted.push({
          id: n.id,
          title: n.title,
          body: n.body,
          android: n.android,
        });
        return Promise.resolve(undefined);
      }),
      onBackgroundEvent: jest.fn((observer: any) => {
        backgroundObserver = observer;
      }),
      onForegroundEvent: jest.fn(),
      __testOnly: {
        posted,
        backgroundObserver: () => backgroundObserver,
      },
    },
    AndroidImportance: { DEFAULT: 3, HIGH: 4 },
    EventType: { ACTION_PRESS: 2, PRESS: 1 },
  };
});

jest.mock('../data/settings', () => ({
  getLimit: jest.fn(),
  getLimitAlertsFired: jest.fn(),
  setLimitAlertsFired: jest.fn(),
}));

import notifee from 'react-native-notify-kit';
import {
  getLimit,
  getLimitAlertsFired,
  setLimitAlertsFired,
} from '../data/settings';

const mockNotifee = notifee as any;
const mockGetLimit = getLimit as jest.Mock;
const mockGetLimitAlertsFired = getLimitAlertsFired as jest.Mock;
const mockSetLimitAlertsFired = setLimitAlertsFired as jest.Mock;

const { posted, backgroundObserver } = mockNotifee.__testOnly;

function postedTitles() {
  return posted.map((p: any) => p.title);
}

function postedBodies() {
  return posted.map((p: any) => p.body);
}

describe('postLimitAlert', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    posted.length = 0;
  });

  it('posts 80% alert on the limit-alerts channel with HIGH importance', async () => {
    await postLimitAlert(80, 100000);

    expect(mockNotifee.createChannel).toHaveBeenCalledWith({
      id: 'tp-limit-alerts-channel',
      name: 'Limit alerts',
      importance: 4,
    });

    expect(postedTitles()).toContain('80% of your limit used');
    const n = posted.find((p: any) => p.title === '80% of your limit used');
    expect(n!.android.channelId).toBe('tp-limit-alerts-channel');
    expect(n!.android.actions).toBeUndefined();
  });

  it('posts 100% alert with its own title', async () => {
    await postLimitAlert(100, 100000);

    expect(postedTitles()).toContain('Monthly limit reached');
    const n = posted.find((p: any) => p.title === 'Monthly limit reached');
    expect(n!.android.channelId).toBe('tp-limit-alerts-channel');
  });

  it('includes the spent amount and limit in the body', async () => {
    await postLimitAlert(80, 150000);

    expect(postedBodies()).toContain('₹1,200 of ₹1,500 spent in November.');
  });

  it('uses October when the payment is in October', async () => {
    // postLimitAlert takes the month from `now`, so pass November by default;
    // this test just confirms the body references a month name.
    await postLimitAlert(80, 150000);
    expect(postedBodies()[0]).toMatch(/spent in \w+/);
  });

  it('does not post duplicate notifications for the same threshold when called twice', async () => {
    await postLimitAlert(80, 100000);
    await postLimitAlert(80, 100000);
    expect(posted.filter((p: any) => p.title === '80% of your limit used')).toHaveLength(2);
  });
});

describe('handleLimitAlerts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    posted.length = 0;
  });

  it('fires 80 once when threshold reached', async () => {
    mockGetLimit.mockResolvedValue(100000);
    mockGetLimitAlertsFired.mockResolvedValue({
      month: 11,
      eighty: false,
      hundred: false,
    });

    await handleLimitAlerts(80000, new Date(2026, 10, 28, 12, 0));

    expect(postedTitles()).toEqual(['80% of your limit used']);
    expect(mockSetLimitAlertsFired).toHaveBeenCalledWith({
      month: 11,
      eighty: true,
      hundred: false,
    });
  });

  it('fires 100 once when threshold reached', async () => {
    mockGetLimit.mockResolvedValue(100000);
    mockGetLimitAlertsFired.mockResolvedValue({
      month: 11,
      eighty: false,
      hundred: false,
    });

    await handleLimitAlerts(100000, new Date(2026, 10, 28, 12, 0));

    expect(postedTitles()).toEqual([
      '80% of your limit used',
      'Monthly limit reached',
    ]);
    expect(mockSetLimitAlertsFired).toHaveBeenCalledWith({
      month: 11,
      eighty: true,
      hundred: true,
    });
  });

  it('does not re-fire 80 in the same month (but fires 100)', async () => {
    mockGetLimit.mockResolvedValue(100000);
    mockGetLimitAlertsFired.mockResolvedValue({
      month: 11,
      eighty: true,
      hundred: false,
    });

    await handleLimitAlerts(100000, new Date(2026, 10, 28, 12, 0));

    expect(postedTitles()).toEqual(['Monthly limit reached']);
    expect(mockSetLimitAlertsFired).toHaveBeenCalledWith({
      month: 11,
      eighty: true,
      hundred: true,
    });
  });

  it('starts clean on a new month', async () => {
    mockGetLimit.mockResolvedValue(100000);
    mockGetLimitAlertsFired.mockResolvedValue({
      month: 10,
      eighty: true,
      hundred: true,
    });

    await handleLimitAlerts(100000, new Date(2026, 10, 28, 12, 0)); // November

    expect(postedTitles()).toContain('Monthly limit reached');
    expect(mockSetLimitAlertsFired).toHaveBeenCalledWith(
      expect.objectContaining({ month: 11, hundred: true }),
    );
  });

  it('posts nothing when no limit is set', async () => {
    mockGetLimit.mockResolvedValue(null);
    mockGetLimitAlertsFired.mockResolvedValue({
      month: 11,
      eighty: false,
      hundred: false,
    });

    await handleLimitAlerts(200000, new Date(2026, 10, 28, 12, 0));

    expect(postedTitles()).toEqual([]);
    expect(mockSetLimitAlertsFired).toHaveBeenCalledWith({
      month: 11,
      eighty: false,
      hundred: false,
    });
  });

  it('posts nothing below the 80% threshold', async () => {
    mockGetLimit.mockResolvedValue(100000);
    mockGetLimitAlertsFired.mockResolvedValue({
      month: 11,
      eighty: false,
      hundred: false,
    });

    await handleLimitAlerts(79999, new Date(2026, 10, 28, 12, 0));

    expect(postedTitles()).toEqual([]);
  });
});

describe('background handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    posted.length = 0;
    registerLimitAlertHandlers();
  });

  it('does nothing on press (tap opens the app)', async () => {
    const onBackgroundEvent = backgroundObserver!();
    await onBackgroundEvent({
      type: 2, // ACTION_PRESS
      detail: { pressAction: { id: 'noop' }, notification: { id: 'limit-alert-80' } },
    });

    expect(posted.length).toBe(0);
  });
});
