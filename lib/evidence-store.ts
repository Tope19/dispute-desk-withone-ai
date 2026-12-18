import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { cases, evidenceItems } from "@/db/schema";
import { needsResponse } from "./case-display";
import { listCases, type Case } from "./cases";
import { evidenceFieldFor, involves, type Email, type EvidenceField } from "./evidence";
import { readEmail, searchEmails } from "./gmail";
import { buildGmailQuery } from "./gmail-query";

export type Suggestion = Email & { field: EvidenceField };

/** Emails that may help. Nothing here is selected or stored. */
export async function suggestEvidence(item: Case): Promise<Suggestion[]> {
  const { customerEmail, chargedAt } = item;
  if (!customerEmail || !chargedAt) return [];
  const query = buildGmailQuery(customerEmail, chargedAt);
  if (!query) return [];
  const emails = await searchEmails(item.userId, query);
  return emails.map((email) => ({
    ...email,
    field: evidenceFieldFor(email, customerEmail),
  }));
}

/**
 * Searches ahead of the user for open cases, so the dashboard can say how many
 * emails may help. Keeps the number and nothing else. A count of 0 is tried
 * again, because an email may have arrived since.
 */
export async function countSuggestions(userId: string): Promise<void> {
  const waiting = (await listCases(userId)).filter(
    (item) => needsResponse(item.status) && !item.suggestionCount,
  );
  for (const item of waiting) {
    const { length } = await suggestEvidence(item);
    await db()
      .update(cases)
      .set({ suggestionCount: length })
      .where(eq(cases.id, item.id));
  }
}

export function listEvidence(caseId: string) {
  return db()
    .select()
    .from(evidenceItems)
    .where(eq(evidenceItems.caseId, caseId));
}

/**
 * Stores what the user ticked, replacing the last selection. Excerpts are read
 * again from Gmail, so a request can't put words into an email, and an email
 * that doesn't involve this customer is refused.
 */
export async function saveEvidence(
  item: Case,
  messageIds: string[],
  rebuttal: string,
): Promise<void> {
  const customerEmail = item.customerEmail ?? "";
  const emails = await Promise.all(
    messageIds.map((id) => readEmail(item.userId, id)),
  );
  if (!emails.every((email) => involves(email, customerEmail))) {
    throw new Error("An email does not involve this customer");
  }

  const approvedAt = new Date();
  // Delete first: a failure part way leaves too little stored, never too much.
  await db().delete(evidenceItems).where(eq(evidenceItems.caseId, item.id));
  if (emails.length > 0) {
    await db().insert(evidenceItems).values(
      emails.map((email) => ({
        caseId: item.id,
        gmailMessageId: email.id,
        evidenceField: evidenceFieldFor(email, customerEmail),
        excerpt: email.snippet,
        approvedAt,
      })),
    );
  }
  // Stripe's copy, if there is one, no longer matches.
  await db()
    .update(cases)
    .set({ rebuttal, savedAt: null })
    .where(eq(cases.id, item.id));
}
