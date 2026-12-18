import "server-only";
import { z } from "zod";
import { callOne } from "./one";

/** Reads from Stripe through One, keeping only the fields we use. */

const disputeSchema = z.object({
  id: z.string(),
  charge: z.string(),
  amount: z.number().int(),
  currency: z.string(),
  reason: z.string(),
  status: z.string(),
  evidence_details: z.object({ due_by: z.number().nullable() }),
});
const disputePageSchema = z.object({
  data: z.array(disputeSchema),
  has_more: z.boolean(),
});
const chargeSchema = z.object({
  created: z.number(),
  description: z.string().nullable(),
  customer: z.string().nullable(),
  receipt_email: z.string().nullable(),
  billing_details: z.object({
    name: z.string().nullable(),
    email: z.string().nullable(),
  }),
});
const customerSchema = z.object({
  name: z.string().nullish(),
  email: z.string().nullish(),
});

export type Dispute = z.infer<typeof disputeSchema>;

export async function fetchDisputes(userId: string): Promise<Dispute[]> {
  const disputes: Dispute[] = [];
  for (;;) {
    const last = disputes.at(-1);
    const page = disputePageSchema.parse(
      await callOne(userId, "stripe", "listDisputes", {
        query: { limit: "100", ...(last && { starting_after: last.id }) },
      }),
    );
    disputes.push(...page.data);
    if (!page.has_more || page.data.length === 0) return disputes;
  }
}

/** Follows charge to customer. The charge's own details win when present. */
export async function fetchCharge(userId: string, chargeId: string) {
  const charge = chargeSchema.parse(
    await callOne(userId, "stripe", "retrieveCharge", {
      pathParams: { charge: chargeId },
    }),
  );
  const details = {
    chargedAt: new Date(charge.created * 1000),
    description: charge.description,
  };
  const customerName = charge.billing_details.name;
  const customerEmail = charge.billing_details.email ?? charge.receipt_email;
  if (!charge.customer || (customerName && customerEmail)) {
    return { ...details, customerName, customerEmail };
  }

  const customer = customerSchema.parse(
    await callOne(userId, "stripe", "retrieveCustomer", {
      pathParams: { customer: charge.customer },
    }),
  );
  return {
    ...details,
    customerName: customerName ?? customer.name ?? null,
    customerEmail: customerEmail ?? customer.email ?? null,
  };
}
