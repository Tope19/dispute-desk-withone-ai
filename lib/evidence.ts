/** Pure: which kind of Stripe evidence an email is. */

export const EVIDENCE_FIELDS = {
  customer_communication: "Customer communication",
  receipt: "Receipt",
  shipping_documentation: "Shipping documentation",
} as const;

export type EvidenceField = keyof typeof EVIDENCE_FIELDS;

export type Email = {
  id: string;
  from: string;
  to: string;
  subject: string;
  /** ISO 8601. */
  date: string;
  /** Gmail's short preview. We never read the body. */
  snippet: string;
};

const SHIPPING = /\b(shipped|shipping|dispatched|delivered|delivery|tracking)\b/i;
const RECEIPT = /\b(receipt|invoice|order|payment|paid)\b/i;

/** The address in a header such as `Ada <ada@example.com>`. */
function address(header: string): string {
  return (/<([^<>]+)>\s*$/.exec(header)?.[1] ?? header).trim().toLowerCase();
}

/** Whether the email is from or to this customer. */
export function involves(email: Email, customerEmail: string): boolean {
  const customer = customerEmail.toLowerCase();
  return [email.from, ...email.to.split(",")].some(
    (header) => address(header) === customer,
  );
}

export function evidenceFieldFor(
  email: Email,
  customerEmail: string,
): EvidenceField {
  // The customer's own words matter more than what they mention.
  if (address(email.from) === customerEmail.toLowerCase()) {
    return "customer_communication";
  }
  const text = `${email.subject} ${email.snippet}`;
  if (SHIPPING.test(text)) return "shipping_documentation";
  if (RECEIPT.test(text)) return "receipt";
  return "customer_communication";
}
