/** Pure helpers for showing cases. */

const HOUR = 60 * 60 * 1000;
const URGENT_HOURS = 72;
export const OPEN_STATUSES = ["needs_response", "warning_needs_response"];
export const CLOSED_STATUSES = [
  "won",
  "lost",
  "warning_closed",
  "charge_refunded",
  "prevented",
];

export const needsResponse = (status: string) => OPEN_STATUSES.includes(status);

/** "product_not_received" becomes "Product not received". */
export function humanize(value: string): string {
  const words = value.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Stripe amounts are in the smallest unit: cents for USD, yen for JPY. */
export function formatMoney(amount: number, currency: string): string {
  const format = new Intl.NumberFormat("en-US", { style: "currency", currency });
  const digits = format.resolvedOptions().maximumFractionDigits ?? 2;
  return format.format(amount / 10 ** digits);
}

export function deadline(dueBy: Date, now: Date) {
  const hours = Math.floor((dueBy.getTime() - now.getTime()) / HOUR);
  if (dueBy <= now) return { label: "Deadline passed", urgent: true };
  const urgent = dueBy.getTime() - now.getTime() < URGENT_HOURS * HOUR;
  if (hours < 1) return { label: "Less than 1h left", urgent };
  const days = Math.floor(hours / 24);
  const label = days > 0 ? `${days}d ${hours % 24}h left` : `${hours}h left`;
  return { label, urgent };
}

type Outcome = { status: string; amount: number; currency: string };

/** Won amounts, one total per currency. */
export function recovered(items: Outcome[]): string[] {
  const totals = new Map<string, number>();
  for (const { status, amount, currency } of items) {
    if (status !== "won") continue;
    totals.set(currency, (totals.get(currency) ?? 0) + amount);
  }
  return [...totals].map(([currency, total]) => formatMoney(total, currency));
}
