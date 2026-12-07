import type { Payment } from '../../data/payments';
import { monthlyTotal } from '../analytics';
import { buildStatementHtml } from '../statementHtml';

function makePayment(overrides: Partial<Payment> = {}): Payment {
  return {
    id: '1',
    amountPaise: 10000,
    payeeName: 'Alice',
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

// paise -> the plain decimal the statement shows (no currency symbol).
function amountText(paise: number): string {
  return (paise / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

describe('buildStatementHtml', () => {
  it('renders the month heading, footnote and one row per payment', () => {
    const payments = [
      makePayment({ id: 'a', payeeName: 'Alice', createdAt: new Date(2026, 9, 5).getTime() }),
      makePayment({ id: 'b', payeeName: 'Bob', createdAt: new Date(2026, 9, 20).getTime() }),
    ];

    const html = buildStatementHtml(payments, 2026, 9);

    expect(html).toContain('October 2026');
    expect(html).toContain('Based on payments recorded in Track Pay');
    expect(html).toContain('Alice');
    expect(html).toContain('Bob');
  });

  it('total equals monthlyTotal for the same month (EVALS D5)', () => {
    const payments = [
      makePayment({ amountPaise: 10000, createdAt: new Date(2026, 9, 5).getTime() }),
      makePayment({ amountPaise: 20000, createdAt: new Date(2026, 9, 20).getTime() }),
    ];

    const html = buildStatementHtml(payments, 2026, 9);
    const total = monthlyTotal(payments, 2026, 9);

    expect(total).toBe(30000);
    expect(html).toContain(amountText(total));
  });

  it('only includes success payments in that local calendar month', () => {
    const payments = [
      makePayment({ id: 'in', payeeName: 'InMonth', amountPaise: 5000, createdAt: new Date(2026, 9, 1).getTime() }),
      makePayment({ id: 'other', payeeName: 'OtherMonth', amountPaise: 7000, createdAt: new Date(2026, 10, 1).getTime() }),
      makePayment({
        id: 'failed',
        payeeName: 'FailedPayee',
        amountPaise: 9000,
        status: 'failed' as unknown as Payment['status'],
        createdAt: new Date(2026, 9, 2).getTime(),
      }),
    ];

    const html = buildStatementHtml(payments, 2026, 9);

    expect(html).toContain('InMonth');
    expect(html).not.toContain('OtherMonth');
    expect(html).not.toContain('FailedPayee');
    // Total matches Analytics, which also ignores the failed and other-month rows.
    expect(html).toContain(amountText(monthlyTotal(payments, 2026, 9)));
  });

  it('an empty month renders a zero total and no payment rows', () => {
    const html = buildStatementHtml([], 2026, 9);

    expect(html).toContain('October 2026');
    expect(html).toContain(amountText(0));
    expect(html).not.toContain('Alice');
  });

  it('escapes HTML special characters in payee and label', () => {
    const payments = [
      makePayment({
        payeeName: 'Ben & Jerry <script>',
        label: '<b>hi</b>',
        createdAt: new Date(2026, 9, 3).getTime(),
      }),
    ];

    const html = buildStatementHtml(payments, 2026, 9);

    expect(html).toContain('&amp;');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('&lt;b&gt;hi&lt;/b&gt;');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<b>hi</b>');
  });
});
