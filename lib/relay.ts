import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { relayEvents } from "@/db/schema";
import { syncCase } from "./cases";
import { countSuggestions } from "./evidence-store";
import { problemOf } from "./one-errors";
import { userIdsFor } from "./user-store";

/** What One posts to us. `payload` is Stripe's own event. */
export const relayEventSchema = z.object({
  platform: z.literal("stripe"),
  eventType: z.enum(["charge.dispute.created", "charge.dispute.closed"]),
  payload: z.object({
    id: z.string().startsWith("evt_"),
    data: z.object({
      object: z.object({ id: z.string().regex(/^(dp|du)_\w+$/) }),
    }),
  }),
});

export type RelayEvent = z.infer<typeof relayEventSchema>;

/** Checks One's HMAC-SHA256 of the exact bytes it sent. */
export function isSigned(body: string, header: string | null, secret: string) {
  const expected = createHmac("sha256", secret).update(body).digest("hex");
  const actual = Buffer.from(header ?? "");
  const wanted = Buffer.from(`sha256=${expected}`);
  return actual.length === wanted.length && timingSafeEqual(actual, wanted);
}

/**
 * Handles one event. Creates or updates a case and counts suggestions; it can
 * never save or file evidence. The event only says which dispute to look at:
 * the facts come from Stripe, so late or out-of-order events do no harm.
 *
 * One doesn't deduplicate, so we do, by Stripe's event id. A failure releases
 * the id and throws, so One's retry gets another go.
 */
export async function handleRelayEvent(
  { eventType, payload }: RelayEvent,
  reference: string,
): Promise<"handled" | "duplicate"> {
  const claimed = await db()
    .insert(relayEvents)
    .values({ id: payload.id, eventType })
    .onConflictDoNothing()
    .returning();
  if (claimed.length === 0) return "duplicate";

  try {
    for (const userId of await userIdsFor(reference)) {
      await updateFor(userId, payload.data.object.id);
    }
  } catch (error) {
    await db().delete(relayEvents).where(eq(relayEvents.id, payload.id));
    throw error;
  }
  return "handled";
}

async function updateFor(userId: string, disputeId: string) {
  try {
    await syncCase(userId, disputeId);
  } catch (error) {
    // Retrying can't fix a grant that was narrowed or revoked.
    if (problemOf(error) === "failed") throw error;
    return;
  }
  // A bonus: the case matters more than the count.
  await countSuggestions(userId).catch(() => {});
}
