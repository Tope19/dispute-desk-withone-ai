import "server-only";
import { z } from "zod";
import { callOne } from "./one";
import type { StripeEvidence } from "./stripe-evidence";

/**
 * Reads from Stripe through One, keeping only the fields we use. Test mode
 * only: live disputes are skipped here, and refused before any write.
 */

const disputeSchema = z.object({
  id: z.string(),
  charge: z.string(),
  amount: z.number().int(),
  currency: z.string(),
  reason: z.string(),
  status: z.string(),
  evidence_details: z.object({ due_by: z.number().nullable() }),
  livemode: z.boolean(),
});
const testDisputeSchema = disputeSchema.extend({ livemode: z.literal(false) });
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
    if (!page.has_more || page.data.length === 0) {
      return disputes.filter(({ livemode }) => !livemode);
    }
  }
}

export async function fetchDispute(
  userId: string,
  disputeId: string,
): Promise<Dispute> {
  return testDisputeSchema.parse(
    await callOne(userId, "stripe", "retrieveDispute", {
      pathParams: { dispute: disputeId },
    }),
  );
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

const statusSchema = z.object({ status: z.string() });
const testStatusSchema = statusSchema.extend({ livemode: z.literal(false) });

/** Read before every write, so a live dispute stops here. */
export async function fetchDisputeStatus(
  userId: string,
  disputeId: string,
): Promise<string> {
  const reply = await callOne(userId, "stripe", "retrieveDispute", {
    pathParams: { dispute: disputeId },
  });
  return testStatusSchema.parse(reply).status;
}

/**
 * Writes evidence and returns the dispute's new status. `submit` is required
 * because Stripe files for good when it is left out.
 */
export async function updateDispute(
  userId: string,
  disputeId: string,
  evidence: StripeEvidence,
  submit: boolean,
): Promise<string> {
  const reply = await callOne(userId, "stripe", "updateDispute", {
    pathParams: { dispute: disputeId },
    body: { evidence, submit },
    encoding: "form",
  });
  return statusSchema.parse(reply).status;
}

/** We only ever connect test-mode accounts. */
export const stripeDisputeUrl = (disputeId: string) =>
  `https://dashboard.stripe.com/test/disputes/${disputeId}`;
