import { z } from "zod";

const DAY = 24 * 60 * 60 * 1000;
const WINDOW_DAYS = 30;
/** The emails an order leaves behind, from confirmed to delivered. */
const KEYWORDS = [
  "order",
  "receipt",
  "payment",
  "shipped",
  "dispatched",
  '"in transit"',
  '"on the way"',
  "delivery",
  "delivered",
  "tracking",
];

const seconds = (time: number) => Math.floor(time / 1000);

/**
 * A narrow Gmail search: one customer, near the charge, about the order.
 * Null when the address isn't a plain email. It comes from Stripe, so it must
 * not be able to widen the search with operators of its own.
 */
export function buildGmailQuery(
  customerEmail: string,
  chargedAt: Date,
): string | null {
  const email = z.email().safeParse(customerEmail);
  if (!email.success) return null;
  const from = seconds(chargedAt.getTime() - WINDOW_DAYS * DAY);
  const to = seconds(chargedAt.getTime() + WINDOW_DAYS * DAY);
  // In Gmail, braces mean "any of these".
  return [
    `{from:${email.data} to:${email.data}}`,
    `after:${from}`,
    `before:${to}`,
    `{${KEYWORDS.join(" ")}}`,
  ].join(" ");
}
