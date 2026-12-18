import type { EvidenceField } from "./evidence";

export type RebuttalInput = {
  reason: string;
  /** Already formatted, such as "$49.00". */
  amount: string;
  customerName: string | null;
  chargedOn: string | null;
  description: string | null;
  /** The kinds of evidence the user ticked. */
  fields: EvidenceField[];
};

const OPENINGS: Record<string, string> = {
  fraudulent: "We believe the card owner made this payment.",
  product_not_received:
    "The customer says this order never arrived. We disagree.",
  product_unacceptable:
    "The customer says this order was faulty or not as described. We disagree.",
  subscription_canceled:
    "The customer says they canceled before this payment. We disagree.",
  duplicate: "This payment is for a separate order. It is not a duplicate.",
  credit_not_processed: "The customer says we owe them a refund. We disagree.",
};
const DEFAULT_OPENING = "We believe this payment is correct.";

const SUPPORT: Record<EvidenceField, string> = {
  receipt: "The order emails below show the purchase.",
  shipping_documentation:
    "The delivery emails below show what happened to the order.",
  customer_communication: "The messages below are between us and the customer.",
};

/** A draft to edit. It only mentions evidence the user has ticked. */
export function draftRebuttal(input: RebuttalInput): string {
  const customer = input.customerName ? ` by ${input.customerName}` : "";
  const date = input.chargedOn ? ` on ${input.chargedOn}` : "";
  const item = input.description ? ` for "${input.description}"` : "";
  const support = (Object.keys(SUPPORT) as EvidenceField[])
    .filter((field) => input.fields.includes(field))
    .map((field) => SUPPORT[field]);
  return [
    OPENINGS[input.reason] ?? DEFAULT_OPENING,
    `The payment of ${input.amount}${item} was made${customer}${date}.`,
    ...support,
  ].join("\n\n");
}
