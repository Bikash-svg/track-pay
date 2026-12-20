import type { Payment } from '../../data/payments';
import {
  monthlyTotal,
  sameDayComparison,
  cumulativeSpendPerDay,
  categoryTotals,
  weekdayTotals,
  topFivePayees,
  daysWithoutPayment,
} from '../analytics';
import { paceSummary } from '../paceSummary';
import { computeMonthStats } from '../monthStats';
import { buildStatementHtml } from '../statementHtml';

function makePayment(overrides: Partial<Payment> = {}): Payment {
  return {
    id: 'p',
    amountPaise: 10000,
    payeeName: 'Cafe Mocha',
    payeeVpa: null,
    label: null,
    category: 'Food',
    status: 'success',
    source: 'manual',
    reviewed: true,
    createdAt: new Date(2026, 9, 5, 10, 0).getTime(),
    paidAt: null,
    upiRef: null,
    ...overrides,
  };
}

const SPEND = makePayment({
  id: 'spend',
  payeeName: 'Cafe Mocha',
  amountPaise: 10000,
  direction: 'spend',
  createdAt: new Date(2026, 9, 5).getTime(),
});
const LEGACY = makePayment({
  id: 'legacy',
  payeeName: 'Auto Rickshaw',
  amountPaise: 2000,
  category: 'Transport',
  createdAt: new Date(2026, 9, 6).getTime(),
});
const RECEIVED = makePayment({
  id: 'received',
  payeeName: 'Rohan',
  amountPaise: 50000,
  category: 'Other',
  direction: 'received',
  createdAt: new Date(2026, 9, 7).getTime(),
});

const PAYMENTS = [SPEND, LEGACY, RECEIVED];

describe('Received payments are excluded from spend maths', () => {
  it('old rows without direction still default to Spend', () => {
    expect(monthlyTotal([LEGACY], 2026, 9)).toBe(2000);
    expect(LEGACY.direction).toBeUndefined();
  });

  it('monthlyTotal sums Spend and old rows only', () => {
    expect(monthlyTotal(PAYMENTS, 2026, 9)).toBe(12000);
  });

  it('sameDayComparison excludes Received', () => {
    const r = sameDayComparison(PAYMENTS, 2026, 9, 10);
    expect(r.thisMonth).toBe(12000);
  });

  it('cumulativeSpendPerDay excludes Received', () => {
    const r = cumulativeSpendPerDay(PAYMENTS, 2026, 9);
    expect(r[30]).toBe(12000);
    expect(r[6]).toBe(12000); // day 7 only has the received payment
  });

  it('categoryTotals and weekdayTotals exclude Received', () => {
    const cats = categoryTotals(PAYMENTS, 2026, 9);
    expect(cats.Food).toBe(10000);
    expect(cats.Transport).toBe(2000);
    expect(cats.Other).toBe(0);
    const weekdays = weekdayTotals(PAYMENTS, 2026, 9);
    expect(weekdays.reduce((a, b) => a + b, 0)).toBe(12000);
  });

  it('topFivePayees ignores Received payees', () => {
    const top = topFivePayees(PAYMENTS, 2026, 9);
    expect(top.map((p) => p.payeeName)).toEqual(['Cafe Mocha', 'Auto Rickshaw']);
    expect(top.some((p) => p.payeeName === 'Rohan')).toBe(false);
  });

  it('daysWithoutPayment only counts Spend days', () => {
    // Oct 2026 has 31 days; spend days are 5 and 6. Day 7 (received) still counts as empty.
    expect(daysWithoutPayment(PAYMENTS, 2026, 9)).toBe(29);
  });

  it('paceSummary excludes Received and monthStats uses that spend', () => {
    const pace = paceSummary(PAYMENTS, 1500000, new Date(2026, 9, 10, 12, 0));
    expect(pace.versusLastMonth.thisMonth).toBe(12000);
    expect(pace.dailyAverage).toBe(1200);
    const stats = computeMonthStats({
      spent: monthlyTotal(PAYMENTS, 2026, 9),
      limit: 1500000,
      now: new Date(2026, 9, 10, 12, 0),
    });
    expect(stats.spent).toBe(12000);
    expect(stats.percentUsed).toBe(0);
    expect(stats.left).toBe(1488000);
  });

  it('statement rows and total exclude Received and still include Spend and legacy rows', () => {
    const html = buildStatementHtml(PAYMENTS, 2026, 9);
    expect(html).toContain('Cafe Mocha');
    expect(html).toContain('Auto Rickshaw');
    expect(html).not.toContain('Rohan');
    expect(html).toContain('120.00');
    expect(html).not.toContain('620.00');
  });
});
