import type { StripeEvidence } from "@/lib/stripe-evidence";

const LABELS: Record<keyof StripeEvidence, string> = {
  customer_name: "Customer",
  customer_email_address: "Customer email",
  product_description: "Product",
  uncategorized_text: "Response and evidence",
};

/** Every field that goes to Stripe, as it will be sent. */
export function EvidenceSummary({ evidence }: { evidence: StripeEvidence }) {
  const fields = Object.entries(evidence) as [keyof StripeEvidence, string][];
  return (
    <dl className="flex flex-col gap-4">
      {fields.map(([field, value]) => (
        <div key={field}>
          <dt className="text-sm opacity-70">{LABELS[field]}</dt>
          <dd className="whitespace-pre-wrap wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
