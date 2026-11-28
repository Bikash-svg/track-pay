import {
  planBackupReminder,
  planDailyReminders,
  planLimitAlerts,
  type BackupReminderInput,
  type LimitAlertInput,
  type PlannerInput,
} from '../notificationPlanner';

// Every date is built with the Date(y, m, d, h, min) constructor (0-indexed
// months) so the tests do not depend on the machine's clock or timezone.

const DEFAULT_TIMES = ['10:00', '14:00', '18:00', '21:00'];
const DEFAULT_QUIET_HOURS = { from: '23:00', to: '07:00' };

function dailyInput(overrides: Partial<PlannerInput> = {}): PlannerInput {
  return {
    reminderTimes: DEFAULT_TIMES,
    quietHours: DEFAULT_QUIET_HOURS,
    paymentsLoggedSinceLastReminder: false,
    noPaymentsTappedSinceLastReminder: false,
    now: new Date(2026, 10, 28, 9, 0), // 28 Nov 2026, 09:00
    ...overrides,
  };
}

function hhmm(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function limitInput(overrides: Partial<LimitAlertInput> = {}): LimitAlertInput {
  return {
    spent: 0,
    limit: 100000, // ₹1,000
    alertsFired: { month: 11, eighty: false, hundred: false },
    now: new Date(2026, 10, 28, 12, 0), // Nov 2026
    ...overrides,
  };
}

function backupInput(overrides: Partial<BackupReminderInput> = {}): BackupReminderInput {
  return {
    backupReminderEnabled: true,
    lastExportTime: null,
    now: new Date(2026, 10, 1, 8, 0), // 1 Nov 2026, 08:00
    ...overrides,
  };
}

describe('planDailyReminders', () => {
  it('R1: plans the four default times later today', () => {
    const out = planDailyReminders(dailyInput());

    expect(out.nextReminderTimes.map(hhmm)).toEqual(['10:00', '14:00', '18:00', '21:00']);
    expect(out.skipped).toBe(0);
  });

  it('R2: follows the setting for 1 to 6 reminder times', () => {
    const candidates = ['08:00', '10:00', '12:00', '14:00', '18:00', '21:00'];

    for (let count = 1; count <= 6; count += 1) {
      const times = candidates.slice(0, count);
      const out = planDailyReminders(dailyInput({ reminderTimes: times, now: new Date(2026, 10, 28, 7, 0) }));

      expect(out.nextReminderTimes.map(hhmm)).toEqual(times);
      expect(out.skipped).toBe(0);
    }
  });

  it('R3: skips a time inside quiet hours instead of moving it', () => {
    const out = planDailyReminders(
      dailyInput({ quietHours: { from: '15:00', to: '19:00' }, now: new Date(2026, 10, 28, 9, 0) }),
    );

    expect(out.nextReminderTimes.map(hhmm)).toEqual(['10:00', '14:00', '21:00']);
    expect(out.skipped).toBe(1);
  });

  it('R3: a time at the start of quiet hours is skipped and the end is not', () => {
    const out = planDailyReminders(
      dailyInput({
        reminderTimes: ['22:00', '23:00', '07:00', '08:00'],
        quietHours: { from: '23:00', to: '07:00' },
        now: new Date(2026, 10, 28, 0, 0),
      }),
    );

    expect(out.nextReminderTimes.map(hhmm)).toEqual(['07:00', '08:00', '22:00']);
    expect(out.skipped).toBe(1);
  });

  it('R4: handles quiet hours that cross midnight', () => {
    const out = planDailyReminders(
      dailyInput({
        reminderTimes: ['06:00', '07:00', '08:00', '22:00', '23:00'],
        quietHours: { from: '23:00', to: '07:00' },
        now: new Date(2026, 10, 28, 5, 0),
      }),
    );

    expect(out.nextReminderTimes.map(hhmm)).toEqual(['07:00', '08:00', '22:00']);
    expect(out.skipped).toBe(2);
  });

  it('R5: skips all reminders when a payment was logged since the previous reminder', () => {
    const out = planDailyReminders(dailyInput({ paymentsLoggedSinceLastReminder: true }));

    expect(out.nextReminderTimes).toEqual([]);
    expect(out.skipped).toBe(4);
  });

  it('R5: skips all reminders when No payments was tapped since the previous reminder', () => {
    const out = planDailyReminders(dailyInput({ noPaymentsTappedSinceLastReminder: true }));

    expect(out.nextReminderTimes).toEqual([]);
    expect(out.skipped).toBe(4);
  });

  it('returns only times after now', () => {
    const out = planDailyReminders(dailyInput({ now: new Date(2026, 10, 28, 15, 30) }));

    expect(out.nextReminderTimes.map(hhmm)).toEqual(['18:00', '21:00']);
    expect(out.skipped).toBe(0);
  });

  it('returns nothing once the last time of the day has passed', () => {
    const out = planDailyReminders(dailyInput({ now: new Date(2026, 10, 28, 21, 30) }));

    expect(out.nextReminderTimes).toEqual([]);
    expect(out.skipped).toBe(0);
  });

  it('skipped counts only the remaining times dropped by a rule', () => {
    const out = planDailyReminders(
      dailyInput({ paymentsLoggedSinceLastReminder: true, now: new Date(2026, 10, 28, 19, 0) }),
    );

    expect(out.nextReminderTimes).toEqual([]);
    expect(out.skipped).toBe(1); // only 21:00 was still ahead
  });

  it('does not treat an empty quiet-hours window as quiet all day', () => {
    const out = planDailyReminders(dailyInput({ quietHours: { from: '23:00', to: '23:00' } }));

    expect(out.nextReminderTimes.map(hhmm)).toEqual(DEFAULT_TIMES);
    expect(out.skipped).toBe(0);
  });

  it('sorts the returned times and ignores malformed entries', () => {
    const out = planDailyReminders(
      dailyInput({ reminderTimes: ['21:00', 'nonsense', '10:00', '24:00', '7:5', '14:00'] }),
    );

    expect(out.nextReminderTimes.map(hhmm)).toEqual(['10:00', '14:00', '21:00']);
    expect(out.skipped).toBe(0);
  });
});

describe('planLimitAlerts', () => {
  it('R13: fires 80 once the threshold is reached', () => {
    const out = planLimitAlerts(limitInput({ spent: 80000 })); // 80% of ₹1,000

    expect(out.fire80).toBe(true);
    expect(out.fire100).toBe(false);
    expect(out.updatedAlertsFired).toEqual({ month: 11, eighty: true, hundred: false });
  });

  it('R13: does not fire 80 below the threshold', () => {
    const out = planLimitAlerts(limitInput({ spent: 79999 }));

    expect(out.fire80).toBe(false);
    expect(out.fire100).toBe(false);
    expect(out.updatedAlertsFired).toEqual({ month: 11, eighty: false, hundred: false });
  });

  it('R13: fires 100 once the threshold is reached', () => {
    const out = planLimitAlerts(limitInput({ spent: 100000 }));

    expect(out.fire80).toBe(true);
    expect(out.fire100).toBe(true);
    expect(out.updatedAlertsFired).toEqual({ month: 11, eighty: true, hundred: true });
  });

  it('R13: fires only 100 when 80 already fired this month', () => {
    const out = planLimitAlerts(
      limitInput({ spent: 120000, alertsFired: { month: 11, eighty: true, hundred: false } }),
    );

    expect(out.fire80).toBe(false);
    expect(out.fire100).toBe(true);
    expect(out.updatedAlertsFired).toEqual({ month: 11, eighty: true, hundred: true });
  });

  it('R13: does not re-fire a threshold already fired this month', () => {
    const out = planLimitAlerts(
      limitInput({ spent: 150000, alertsFired: { month: 11, eighty: true, hundred: true } }),
    );

    expect(out.fire80).toBe(false);
    expect(out.fire100).toBe(false);
    expect(out.updatedAlertsFired).toEqual({ month: 11, eighty: true, hundred: true });
  });

  it('R13: a new month starts clean', () => {
    const out = planLimitAlerts(
      limitInput({ spent: 100000, alertsFired: { month: 10, eighty: true, hundred: true } }),
    );

    expect(out.fire80).toBe(true);
    expect(out.fire100).toBe(true);
    expect(out.updatedAlertsFired).toEqual({ month: 11, eighty: true, hundred: true });
  });

  it('R13: no alerts when no limit is set', () => {
    const out = planLimitAlerts(limitInput({ spent: 500000, limit: null }));

    expect(out.fire80).toBe(false);
    expect(out.fire100).toBe(false);
    expect(out.updatedAlertsFired).toEqual({ month: 11, eighty: false, hundred: false });
  });

  it('R13: a zero limit counts as no limit', () => {
    const out = planLimitAlerts(limitInput({ spent: 500000, limit: 0 }));

    expect(out.fire80).toBe(false);
    expect(out.fire100).toBe(false);
  });

  it('reports the calendar month as 1 to 12', () => {
    const december = planLimitAlerts(limitInput({ now: new Date(2026, 11, 15, 12, 0) }));
    const january = planLimitAlerts(limitInput({ now: new Date(2027, 0, 15, 12, 0) }));

    expect(december.updatedAlertsFired.month).toBe(12);
    expect(january.updatedAlertsFired.month).toBe(1);
  });
});

describe('planBackupReminder', () => {
  it('R14: fires on the 1st at 10:00 when nothing was exported this month', () => {
    const out = planBackupReminder(backupInput());

    expect(out.shouldFire).toBe(true);
    expect(out.fireAt).toEqual(new Date(2026, 10, 1, 10, 0));
  });

  it('R14: fires when the last export was in an earlier month', () => {
    const out = planBackupReminder(backupInput({ lastExportTime: new Date(2026, 9, 31, 23, 59).getTime() }));

    expect(out.shouldFire).toBe(true);
    expect(out.fireAt).toEqual(new Date(2026, 10, 1, 10, 0));
  });

  it('R14: does not fire when already exported this month', () => {
    const out = planBackupReminder(backupInput({ lastExportTime: new Date(2026, 10, 1, 0, 0).getTime() }));

    expect(out.shouldFire).toBe(false);
    expect(out.fireAt).toBeNull();
  });

  it('R14: does not fire when the reminder is switched off', () => {
    const out = planBackupReminder(backupInput({ backupReminderEnabled: false }));

    expect(out.shouldFire).toBe(false);
    expect(out.fireAt).toBeNull();
  });

  it('R14: does not fire on any day other than the 1st', () => {
    const out = planBackupReminder(backupInput({ now: new Date(2026, 10, 2, 8, 0) }));

    expect(out.shouldFire).toBe(false);
    expect(out.fireAt).toBeNull();
  });
});
