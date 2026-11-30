import type { TransactionData } from '../components/dashboard/TransactionReceiptModal';
import { totalFees, type ApplicationFees } from './portalTypes';

/**
 * One payment-allocation rule for the whole portal.
 *
 * Receipts in this preview are not tied to a single application, so the
 * settled amount is spread across invoices in proportion to their fee total.
 * Every surface (dashboard, payments view, application detail) must read its
 * "paid" and "outstanding" figures from here so the same invoice never shows
 * two different numbers.
 */

export interface PayableApplication {
  id: string;
  fees: ApplicationFees;
}

export interface ApplicationAllocation {
  total: number;
  paid: number;
  outstanding: number;
}

export interface PaymentAllocation {
  /** Sum of every invoice on file. */
  totalEstimated: number;
  /** Money actually taken — every non-declined receipt, even above the estimate. */
  settled: number;
  /** Settled money applied to invoices (never more than `totalEstimated`). */
  paid: number;
  outstanding: number;
  byApplication: Record<string, ApplicationAllocation>;
}

const toCents = (value: number) => Math.round(value * 100);
const toMoney = (cents: number) => cents / 100;

/** A declined attempt never counts towards money paid. */
export const isSettledTransaction = (tx: TransactionData) => tx.status !== 'Declined';

export const settledTotal = (transactions: TransactionData[]) =>
  toMoney(
    transactions
      .filter(isSettledTransaction)
      .reduce((sum, tx) => sum + toCents(Math.abs(tx.amount)), 0)
  );

export const allocatePayments = (
  applications: PayableApplication[],
  transactions: TransactionData[]
): PaymentAllocation => {
  const invoiceCents = applications.map((app) => toCents(totalFees(app.fees)));
  const totalCents = invoiceCents.reduce((sum, value) => sum + value, 0);
  const settledCents = toCents(settledTotal(transactions));
  const paidCents = Math.min(settledCents, totalCents);

  // Proportional share per invoice, floored to whole cents…
  const rawShares = invoiceCents.map((cents) =>
    totalCents === 0 ? 0 : (cents / totalCents) * paidCents
  );
  const allocated = rawShares.map(Math.floor);

  // …then the leftover cents go to the largest remainders, so the shares add
  // up to exactly the amount applied.
  let remainder = paidCents - allocated.reduce((sum, value) => sum + value, 0);
  const byFraction = rawShares
    .map((share, index) => ({ index, fraction: share - Math.floor(share) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (const entry of byFraction) {
    if (remainder <= 0) break;
    if (allocated[entry.index] >= invoiceCents[entry.index]) continue;
    allocated[entry.index] += 1;
    remainder -= 1;
  }

  const byApplication: Record<string, ApplicationAllocation> = {};
  applications.forEach((app, index) => {
    const total = toMoney(invoiceCents[index]);
    const paid = toMoney(allocated[index]);
    byApplication[app.id] = { total, paid, outstanding: toMoney(invoiceCents[index] - allocated[index]) };
  });

  return {
    totalEstimated: toMoney(totalCents),
    settled: toMoney(settledCents),
    paid: toMoney(paidCents),
    outstanding: toMoney(totalCents - paidCents),
    byApplication,
  };
};

/** Paid / outstanding for one invoice, with the same rule everywhere. */
export const allocationFor = (allocation: PaymentAllocation, applicationId: string): ApplicationAllocation =>
  allocation.byApplication[applicationId] ?? { total: 0, paid: 0, outstanding: 0 };
