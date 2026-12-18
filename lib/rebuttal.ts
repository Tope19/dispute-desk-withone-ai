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
  fraudulent: "We believe the cardholder made this purchase.",
  product_not_received: "We dispute the claim that this order was not received.",
  product_unacceptable:
    "We dispute the claim that this order was defective or not as described.",
  subscription_canceled:
    "We dispute the claim that this subscription was canceled before the charge.",
  duplicate: "This charge is for a separate purchase and is not a duplicate.",
  credit_not_processed: "We dispute the claim that a refund is owed.",
};
const DEFAULT_OPENING = "We believe this charge is valid.";

const SUPPORT: Record<EvidenceField, string> = {
  receipt: "The order emails below record the purchase.",
  shipping_documentation: "The shipping emails below record the delivery status.",
  customer_communication:
    "The messages below show our correspondence with the customer.",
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
    `The charge of ${input.amount}${item} was made${customer}${date}.`,
    ...support,
  ].join("\n\n");
}
