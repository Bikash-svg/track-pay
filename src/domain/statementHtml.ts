// Monthly PDF statement builder (Step 4-D.13).
//
// Pure TypeScript: no React, no react-native, no expo, no storage, no console,
// no Date.now() and no network. The caller passes the payments and the month,
// so the output is deterministic and the tests are timezone-independent.
//
// EVALS D5: the statement total is monthlyTotal() from analytics.ts, the same
// function the Analytics screen uses, so the two can never disagree.
//
// All amounts are integer paise (D10, GUARDRAILS §1.3). A payment belongs to a
// month by the local-time fields of createdAt, exactly like monthlyTotal.

import type { Payment } from '../data/payments';
import { monthlyTotal } from './analytics';

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMoney(paise: number): string {
  const rupees = paise / 100;
  return `₹${rupees.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  return `${d.getDate()} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
}

function isSuccess(p: Payment): boolean {
  return (p.status as string) === 'success';
}

function inMonth(p: Payment, year: number, month: number): boolean {
  const d = new Date(p.createdAt);
  return d.getFullYear() === year && d.getMonth() === month;
}

export function buildStatementHtml(
  payments: readonly Payment[],
  year: number,
  month: number,
): string {
  const rows = payments
    .filter((p) => isSuccess(p) && inMonth(p, year, month))
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((p) => {
      const meta = p.label
        ? `<div class="label">${escapeHtml(p.label)}</div>`
        : '';
      return (
        '<tr>' +
        `<td class="date">${escapeHtml(formatDate(p.createdAt))}</td>` +
        `<td class="payee">${escapeHtml(p.payeeName)}${meta}</td>` +
        `<td class="category">${escapeHtml(p.category)}</td>` +
        `<td class="amount">${escapeHtml(formatMoney(p.amountPaise))}</td>` +
        '</tr>'
      );
    })
    .join('');

  const total = monthlyTotal(payments, year, month);
  const heading = new Date(year, month, 1).toLocaleString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Track Pay statement — ${escapeHtml(heading)}</title>
<style>
  body { font-family: -apple-system, "Segoe UI", Roboto, sans-serif; color: black; margin: 24px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .brand { color: dimgray; font-size: 13px; margin-bottom: 20px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th { text-align: left; color: gray; font-weight: 600; border-bottom: 1px solid lightgray; padding: 8px 6px; }
  td { border-bottom: 1px solid gainsboro; padding: 8px 6px; vertical-align: top; }
  td.amount, th.amount { text-align: right; white-space: nowrap; }
  td.date { white-space: nowrap; }
  .label { color: gray; font-size: 12px; margin-top: 2px; }
  .total-row td { border-bottom: 0; border-top: 2px solid black; font-weight: 700; padding-top: 12px; }
  .note { color: gray; font-size: 11px; margin-top: 24px; }
</style>
</head>
<body>
<h1>Track Pay statement</h1>
<div class="brand">${escapeHtml(heading)}</div>
<table>
<thead>
<tr><th>Date</th><th>Payee</th><th>Category</th><th class="amount">Amount</th></tr>
</thead>
<tbody>
${rows}
<tr class="total-row"><td colspan="3">Total</td><td class="amount">${escapeHtml(formatMoney(total))}</td></tr>
</tbody>
</table>
<div class="note">Based on payments recorded in Track Pay</div>
</body>
</html>`;
}
