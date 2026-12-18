import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";
import type { StripeEvidence } from "./stripe-evidence";

/**
 * Ties a sign-off to the exact evidence on screen. If the draft changes in
 * another tab, the old token stops matching and nothing is sent.
 */
export function confirmToken(caseId: string, evidence: StripeEvidence): string {
  return createHmac("sha256", env().SESSION_SECRET)
    .update(JSON.stringify(["confirm", caseId, evidence]))
    .digest("base64url");
}

export function isConfirmed(
  token: string,
  caseId: string,
  evidence: StripeEvidence,
): boolean {
  const actual = Buffer.from(token);
  const expected = Buffer.from(confirmToken(caseId, evidence));
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
