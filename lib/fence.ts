import "server-only";
import { callOne } from "./one";
import { BlockedByGrantError } from "./one-errors";

export type FenceResult =
  | { blocked: true; status: 403; requestId: string }
  | { blocked: false };

/**
 * Tries to send an email, which Dispute Desk never asked to do. The empty body
 * is deliberate: if One let it through, Gmail's action would reject it.
 */
export async function testFence(userId: string): Promise<FenceResult> {
  try {
    await callOne(userId, "gmail", "sendEmail", { body: {} });
  } catch (error) {
    if (error instanceof BlockedByGrantError) {
      return { blocked: true, status: 403, requestId: error.requestId };
    }
    throw error;
  }
  return { blocked: false };
}
