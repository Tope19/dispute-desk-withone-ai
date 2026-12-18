import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { cases, evidenceItems } from "@/db/schema";
import { needsResponse } from "./case-display";
import type { Case } from "./cases";
import { isConfirmed } from "./confirm-token";
import { listEvidence } from "./evidence-store";
import { fetchDisputeStatus, updateDispute } from "./stripe";
import { buildStripeEvidence } from "./stripe-evidence";

export type SignOff = "done" | "changed" | "closed";

/** The evidence for a saved draft. */
export async function evidenceFor(item: Case) {
  return buildStripeEvidence(item, await listEvidence(item.id));
}

/**
 * Sends the evidence to Stripe. Only the save and file routes call this, and
 * each needs a token from the review the user clicked on.
 */
export async function signOff(
  item: Case,
  token: string,
  { submit }: { submit: boolean },
): Promise<SignOff> {
  const evidence = await evidenceFor(item);
  if (!isConfirmed(token, item.id, evidence)) return "changed";

  // Ask Stripe, not our copy: it may have been filed a moment ago.
  const before = await fetchDisputeStatus(item.userId, item.disputeId);
  if (!needsResponse(before)) {
    await setCase(item.id, { status: before });
    return "closed";
  }

  const { userId, disputeId } = item;
  const status = await updateDispute(userId, disputeId, evidence, submit);
  if (!submit) {
    await setCase(item.id, { status, savedAt: new Date() });
    return "done";
  }
  await setCase(item.id, { status, filedAt: new Date() });
  // Filed, so the excerpts have done their job.
  await db()
    .update(evidenceItems)
    .set({ excerpt: null })
    .where(eq(evidenceItems.caseId, item.id));
  return "done";
}

function setCase(id: string, values: Partial<typeof cases.$inferInsert>) {
  return db().update(cases).set(values).where(eq(cases.id, id));
}
