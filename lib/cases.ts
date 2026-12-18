import "server-only";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { cases } from "@/db/schema";
import { CLOSED_STATUSES, OPEN_STATUSES } from "./case-display";
import { GrantRevokedError } from "./one-errors";
import { currentUserId } from "./session";
import {
  fetchCharge,
  fetchDispute,
  fetchDisputes,
  type Dispute,
} from "./stripe";

export type Case = typeof cases.$inferSelect;

/** A case is useful without these, so only a lost grant stops the sync. */
async function chargeOrNothing(userId: string, chargeId: string) {
  try {
    return await fetchCharge(userId, chargeId);
  } catch (error) {
    if (error instanceof GrantRevokedError) throw error;
    return {};
  }
}

async function saveCase(userId: string, dispute: Dispute, existing?: Case) {
  const dueBy = dispute.evidence_details.due_by;
  // A charge doesn't change, so read it once. Retry only if that failed.
  const charge = existing?.chargedAt
    ? {}
    : await chargeOrNothing(userId, dispute.charge);
  const values = {
    amount: dispute.amount,
    currency: dispute.currency,
    reason: dispute.reason,
    status: dispute.status,
    dueBy: dueBy ? new Date(dueBy * 1000) : null,
    ...charge,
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
  await Promise.all(
    disputes.map((dispute) =>
      saveCase(userId, dispute, byDispute.get(dispute.id)),
    ),
  );
}

/** Brings one case up to date with Stripe. Reads only; never files. */
export async function syncCase(userId: string, disputeId: string) {
  const [dispute, saved] = await Promise.all([
    fetchDispute(userId, disputeId),
    listCases(userId),
  ]);
  const existing = saved.find((item) => item.disputeId === disputeId);
  await saveCase(userId, dispute, existing);
}

/** Changes when a case appears or changes status. Reads our database only. */
export async function casesVersion(userId: string): Promise<string> {
  const rows = await db()
    .select({ id: cases.id, status: cases.status })
    .from(cases)
    .where(eq(cases.userId, userId))
    .orderBy(asc(cases.id));
  return rows.map(({ id, status }) => `${id}:${status}`).join();
}

/** Cases needing a response first, closed ones last, then by deadline. */
export function listCases(userId: string): Promise<Case[]> {
  return db()
    .select()
    .from(cases)
    .where(eq(cases.userId, userId))
    .orderBy(
      desc(inArray(cases.status, OPEN_STATUSES)),
      inArray(cases.status, CLOSED_STATUSES),
      asc(cases.dueBy),
    );
}

/** Null when the case doesn't exist or belongs to someone else. */
export async function getCase(userId: string, id: string): Promise<Case | null> {
  const [item] = await db()
    .select()
    .from(cases)
    .where(and(eq(cases.id, id), eq(cases.userId, userId)));
  return item ?? null;
}

/** The signed-in user's case for a page's `[id]`, or null. */
export async function findCase(
  params: Promise<{ id: string }>,
): Promise<Case | null> {
  const userId = await currentUserId();
  const id = z.uuid().safeParse((await params).id);
  return userId && id.success ? getCase(userId, id.data) : null;
}
