// Step 9.1 — maths consistency (EVALS A13).
//
// One fixed month is fed to every surface that shows a total, and each surface
// is checked against the same source of truth:
//   - ARCHITECTURE.md §7 / EVALS A9 canonical example
//   - computeMonthStats, paceSummary, analytics, statementHtml, notificationPlanner
//   - groupByMonth (History month headers)
//
// This suite is pure: no React, no platform code, no storage, no Date.now().
// A payment belongs to a month by its user-chosen createdAt (owner-confirmed),
// and old failed rows are never counted. Lending is a separate store and is not
// part of any number here.
//
// Fixture amounts are obviously fake. They sum to the A9 spent value:
//   60000 + 45000 + 120000 + 88000 + 50000 = 363000 paise (₹3,630).

import type { Payment } from '../../data/payments';
import {
  categoryTotals,
  monthlyTotal,
  topFivePayees,
  weekdayTotals,
} from '../analytics';
import { computeMonthStats } from '../monthStats';
import { paceSummary } from '../paceSummary';
import { buildStatementHtml } from '../statementHtml';
import { planLimitAlerts } from '../notificationPlanner';
import { groupByMonth } from '../../features/history/groupByMonth';

const YEAR = 2026;
const MONTH = 9; // October (0-indexed)
const LIMIT = 1500000; // ₹15,000
const NOW = new Date(2026, 9, 11); // 11 Oct 2026

function makePayment(overrides: Partial<Payment> = {}): Payment {
  return {
    id: 'p',
    amountPaise: 0,
    payeeName: 'Payee',
    payeeVpa: null,
    label: null,
    category: 'Other',
    status: 'success',
    source: 'manual',
    reviewed: true,
    createdAt: new Date(YEAR, MONTH, 1, 10, 0).getTime(),
    paidAt: null,
    upiRef: null,
    ...overrides,
  };
}

const OCTOBER_PAYMENTS: readonly Payment[] = [
  makePayment({
    id: 'p1',
    amountPaise: 60000,
    payeeName: 'Cafe Mocha',
    category: 'Food',
    createdAt: new Date(2026, 9, 2, 9, 0).getTime(),
  }),
  makePayment({
    id: 'p2',
    amountPaise: 45000,
    payeeName: 'Auto Rickshaw',
    category: 'Transport',
    createdAt: new Date(2026, 9, 5, 18, 30).getTime(),
  }),
  makePayment({
    id: 'p3',
    amountPaise: 120000,
    payeeName: 'City Store',
    category: 'Shopping',
    createdAt: new Date(2026, 9, 9, 12, 0).getTime(),
  }),
  makePayment({
    id: 'p4',
    amountPaise: 88000,
    payeeName: 'Power Board',
    category: 'Bills',
    createdAt: new Date(2026, 9, 11, 8, 15).getTime(),
  }),
  makePayment({
    id: 'p5',
    amountPaise: 50000,
    payeeName: 'Cafe Mocha',
    category: 'Food',
    createdAt: new Date(2026, 9, 11, 20, 0).getTime(),
  }),
];

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

// Reads the "Total" cell back out of the generated statement so the PDF total is
// compared as a number, not just as a substring.
function statementTotalPaise(html: string): number {
  const match = /<tr class="total-row">[\s\S]*?<td class="amount">(.*?)<\/td>/.exec(html);
  if (!match) throw new Error('statement has no total row');
  const rupees = Number(match[1].replace(/[₹,\s]/g, ''));
  return Math.round(rupees * 100);
}

describe('9.1 maths consistency — canonical A9 example (11 Oct 2026)', () => {
  it('monthlyTotal sums every success payment dated in October 2026', () => {
    expect(monthlyTotal(OCTOBER_PAYMENTS, YEAR, MONTH)).toBe(363000);
  });

  it('computeMonthStats matches ARCHITECTURE §7 exactly', () => {
    const stats = computeMonthStats({ spent: 363000, limit: LIMIT, now: NOW });

    expect(stats.spent).toBe(363000); // ₹3,630
    expect(stats.dailyAverage).toBe(33000); // ₹330 a day
    expect(stats.projectedMonthEnd).toBe(1023000); // ₹10,230
    expect(stats.headroom).toBe(477000); // ₹4,770
    expect(stats.left).toBe(1137000); // ₹11,370
    expect(stats.percentUsed).toBe(24); // 24%
    expect(stats.allowancePerDay).toBe(56800); // ₹568 a day for 20 days
    // ARCHITECTURE §7 only warns from 80% (Step 3.1 decision 4e): 24% is 'ok'.
    // The 9.1 execution prompt said 'warn'; that conflicts with the approved
    // spec and monthStats.test.ts, so the spec is asserted here.
    expect(stats.level).toBe('ok');
    expect(stats.daysElapsed).toBe(11);
    expect(stats.daysRemaining).toBe(20);
    expect(stats.daysInMonth).toBe(31);
  });

  it('the example reconciles: daily average x days = projected, limit - projected = headroom', () => {
    const stats = computeMonthStats({ spent: 363000, limit: LIMIT, now: NOW });

    expect(stats.dailyAverage * stats.daysInMonth).toBe(stats.projectedMonthEnd);
    expect(stats.limit! - stats.projectedMonthEnd).toBe(stats.headroom);
    expect(stats.limit! - stats.spent).toBe(stats.left);
  });

  it('paceSummary agrees with computeMonthStats on spent, daily average, projected and headroom', () => {
    const stats = computeMonthStats({ spent: 363000, limit: LIMIT, now: NOW });
    const pace = paceSummary(OCTOBER_PAYMENTS, LIMIT, NOW);

    // PaceSummary has no own `spent` field: it is monthlyTotal, and because the
    // fixture has no future-dated rows, sameDayComparison.thisMonth is the same
    // figure.
    expect(monthlyTotal(OCTOBER_PAYMENTS, YEAR, MONTH)).toBe(stats.spent);
    expect(pace.versusLastMonth.thisMonth).toBe(stats.spent);
    expect(pace.dailyAverage).toBe(stats.dailyAverage);
    expect(pace.projectedMonthEnd).toBe(stats.projectedMonthEnd);
    expect(pace.headroom).toBe(stats.headroom);
  });

  it('category, weekday and top-five payee totals all sum to monthlyTotal', () => {
    const total = monthlyTotal(OCTOBER_PAYMENTS, YEAR, MONTH);

    expect(sum(Object.values(categoryTotals(OCTOBER_PAYMENTS, YEAR, MONTH)))).toBe(total);
    expect(sum(weekdayTotals(OCTOBER_PAYMENTS, YEAR, MONTH))).toBe(total);

    const payees = topFivePayees(OCTOBER_PAYMENTS, YEAR, MONTH);
    expect(sum(payees.map((p) => p.totalPaise))).toBe(total);
    expect(payees[0]).toEqual({ payeeName: 'City Store', totalPaise: 120000, count: 1 });
  });

  it('groupByMonth gives the same October total as monthlyTotal', () => {
    const groups = groupByMonth(OCTOBER_PAYMENTS);
    const october = groups.find((g) => g.year === YEAR && g.month === MONTH);

    expect(october).toBeDefined();
    expect(sum(october!.payments.map((p) => p.amountPaise))).toBe(
      monthlyTotal(OCTOBER_PAYMENTS, YEAR, MONTH),
    );
  });

  it('the PDF statement total equals monthlyTotal and shows ₹3,630', () => {
    const html = buildStatementHtml(OCTOBER_PAYMENTS, YEAR, MONTH);

    expect(html).toContain('₹3,630.00');
    expect(statementTotalPaise(html)).toBe(monthlyTotal(OCTOBER_PAYMENTS, YEAR, MONTH));
  });

  it('24% used fires no 80 or 100 limit alert (thresholds are covered in notificationPlanner.test.ts)', () => {
    const out = planLimitAlerts({
      spent: 363000,
      limit: LIMIT,
      alertsFired: { month: 0, eighty: false, hundred: false },
      now: NOW,
    });

    expect(out.fire80).toBe(false);
    expect(out.fire100).toBe(false);
    expect(out.updatedAlertsFired).toEqual({ month: 10, eighty: false, hundred: false });
  });
});

describe('9.1 maths consistency — empty month', () => {
  const EMPTY: readonly Payment[] = [];

  it('every total is zero and nothing divides by zero', () => {
    const stats = computeMonthStats({ spent: 0, limit: LIMIT, now: NOW });
    const pace = paceSummary(EMPTY, LIMIT, NOW);

    expect(monthlyTotal(EMPTY, YEAR, MONTH)).toBe(0);
    for (const value of Object.values(stats)) {
      if (typeof value === 'number') expect(Number.isFinite(value)).toBe(true);
    }
    expect(stats.spent).toBe(0);
    expect(stats.dailyAverage).toBe(0);
    expect(stats.projectedMonthEnd).toBe(0);
    expect(stats.left).toBe(LIMIT);
    expect(stats.headroom).toBe(LIMIT);
    expect(stats.percentUsed).toBe(0);
    expect(stats.allowancePerDay).toBe(75000); // ₹15,000 over 20 days
    expect(stats.level).toBe('ok');

    expect(pace.dailyAverage).toBe(0);
    expect(pace.projectedMonthEnd).toBe(0);
    expect(pace.headroom).toBe(LIMIT);
    expect(pace.versusLastMonth.thisMonth).toBe(0);
  });

  it('category, weekday and payee totals are empty and the statement is ₹0', () => {
    expect(sum(Object.values(categoryTotals(EMPTY, YEAR, MONTH)))).toBe(0);
    expect(sum(weekdayTotals(EMPTY, YEAR, MONTH))).toBe(0);
    expect(topFivePayees(EMPTY, YEAR, MONTH)).toEqual([]);
    expect(groupByMonth(EMPTY)).toEqual([]);

    const html = buildStatementHtml(EMPTY, YEAR, MONTH);
    expect(html).toContain('₹0.00');
    expect(statementTotalPaise(html)).toBe(0);
  });

  it('an empty month fires no limit alert', () => {
    const out = planLimitAlerts({
      spent: 0,
      limit: LIMIT,
      alertsFired: { month: 0, eighty: false, hundred: false },
      now: NOW,
    });

    expect(out.fire80).toBe(false);
    expect(out.fire100).toBe(false);
  });
});
