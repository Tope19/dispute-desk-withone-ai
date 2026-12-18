import { EVIDENCE_FIELDS, type EvidenceField } from "./evidence";

/**
 * The text fields we fill in. Stripe's receipt, shipping and communication
 * fields only take uploaded files, so excerpts go in `uncategorized_text`
 * under those headings.
 */
export type StripeEvidence = {
  customer_name?: string;
  customer_email_address?: string;
  product_description?: string;
  uncategorized_text: string;
};

type CaseDetails = {
  customerName: string | null;
  customerEmail: string | null;
  description: string | null;
  rebuttal: string | null;
};
type Item = { evidenceField: string; excerpt: string | null };

/** Exactly what goes to Stripe, and exactly what the user is shown. */
export function buildStripeEvidence(
  details: CaseDetails,
  items: Item[],
): StripeEvidence {
  const sections = (Object.keys(EVIDENCE_FIELDS) as EvidenceField[]).flatMap(
    (field) => {
      const excerpts = items
        .filter((item) => item.evidenceField === field && item.excerpt)
        .map((item) => `- ${item.excerpt}`)
        .sort();
      if (excerpts.length === 0) return [];
      return `${EVIDENCE_FIELDS[field]} (from our emails):\n${excerpts.join("\n")}`;
    },
  );
  return {
    ...(details.customerName && { customer_name: details.customerName }),
    ...(details.customerEmail && {
      customer_email_address: details.customerEmail,
    }),
    ...(details.description && { product_description: details.description }),
    uncategorized_text: [details.rebuttal?.trim() ?? "", ...sections]
      .filter(Boolean)
      .join("\n\n"),
  };
}
