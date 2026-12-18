import "server-only";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { cases } from "@/db/schema";
import { OPEN_STATUSES } from "./case-display";
import { GrantRevokedError } from "./one-errors";
import { fetchCustomer, fetchDisputes, type Dispute } from "./stripe";

export type Case = typeof cases.$inferSelect;

/** A case is still useful without a customer, so only a lost grant stops it. */
async function customerOrNull(userId: string, chargeId: string) {
  try {
    return await fetchCustomer(userId, chargeId);
  } catch (error) {
    if (error instanceof GrantRevokedError) throw error;
    return { name: null, email: null };
  }
}

async function saveCase(userId: string, dispute: Dispute, existing?: Case) {
  const dueBy = dispute.evidence_details.due_by;
  const current = {
    amount: dispute.amount,
    currency: dispute.currency,
    reason: dispute.reason,
    status: dispute.status,
    dueBy: dueBy ? new Date(dueBy * 1000) : null,
  };
  // Look the customer up again until we have an email to search with.
  const customer = existing?.customerEmail
    ? { name: existing.customerName, email: existing.customerEmail }
    : await customerOrNull(userId, dispute.charge);
  const values = {
    ...current,
    customerName: customer.name,
    customerEmail: customer.email,
  };
  await db()
    .insert(cases)
    .values({
      ...values,
      userId,
      disputeId: dispute.id,
      chargeId: dispute.charge,
    })
    .onConflictDoUpdate({
      target: [cases.userId, cases.disputeId],
      set: values,
    });
}

/** Copies the user's disputes from Stripe. Reads only; never files. */
export async function syncCases(userId: string): Promise<void> {
  const [disputes, saved] = await Promise.all([
    fetchDisputes(userId),
    listCases(userId),
  ]);
  const byDispute = new Map(saved.map((item) => [item.disputeId, item]));
  for (const dispute of disputes) {
    await saveCase(userId, dispute, byDispute.get(dispute.id));
  }
}

/** Cases needing a response first, soonest deadline on top. */
export function listCases(userId: string): Promise<Case[]> {
  return db()
    .select()
    .from(cases)
    .where(eq(cases.userId, userId))
    .orderBy(desc(inArray(cases.status, OPEN_STATUSES)), asc(cases.dueBy));
}
