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

/** Stripe's dispute reasons, as the customer would put them. */
const CLAIMS: Record<string, string> = {
  product_not_received: "says it never arrived",
  product_unacceptable: "says it was faulty or wrong",
  fraudulent: "says they didn't make this payment",
  unrecognized: "doesn't recognize this payment",
  subscription_canceled: "says they canceled",
  duplicate: "says they paid twice",
  credit_not_processed: "says you owe them a refund",
};

/** One plain sentence: "Ada says it never arrived". */
export function claimOf(item: {
  reason: string;
  customerName: string | null;
  customerEmail: string | null;
}): string {
  const customer = item.customerName ?? item.customerEmail ?? "A customer";
  return `${customer} ${CLAIMS[item.reason] ?? "wants their money back"}`;
}

const STATUSES: Record<string, string> = {
  needs_response: "Needs your reply",
  under_review: "Bank is deciding",
  won: "You won",
  lost: "You lost",
};

export const statusLabel = (status: string) =>
  STATUSES[status] ?? humanize(status);

/** Stripe amounts are in the smallest unit: cents for USD, yen for JPY. */
export function formatMoney(amount: number, currency: string): string {
  const format = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  });
  const digits = format.resolvedOptions().maximumFractionDigits ?? 2;
  return format.format(amount / 10 ** digits);
}

export const formatDay = (date: Date) =>
  date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });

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

export type Stage = "answer" | "bank" | "won" | "lost" | "closed";

/** Where a case is, from the merchant's side. */
export function stageOf(status: string): Stage {
  if (needsResponse(status)) return "answer";
  if (status === "won") return "won";
  if (status === "lost" || status === "charge_refunded") return "lost";
  return CLOSED_STATUSES.includes(status) ? "closed" : "bank";
}

export type Money = {
  currency: string;
  total: number;
  stages: { stage: Stage; amount: number; count: number }[];
};

/** Disputed money by stage, one entry per currency. */
export function moneyByStage(items: Outcome[]): Money[] {
  const order: Stage[] = ["answer", "bank", "won", "lost"];
  const currencies = [...new Set(items.map(({ currency }) => currency))];
  return currencies.map((currency) => {
    const stages = order.map((stage) => {
      const matches = items.filter(
        (item) => item.currency === currency && stageOf(item.status) === stage,
      );
      const amount = matches.reduce((sum, item) => sum + item.amount, 0);
      return { stage, amount, count: matches.length };
    });
    const total = stages.reduce((sum, { amount }) => sum + amount, 0);
    return { currency, total, stages };
  });
}
