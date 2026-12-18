import "server-only";
import { db } from "@/db";
import { activityLog } from "@/db/schema";

type Entry = Omit<typeof activityLog.$inferInsert, "id" | "createdAt">;

/**
 * Records one call to One. A failed write is reported but never thrown: the
 * call has already happened, and an error here could prompt a repeat filing.
 */
export async function logActivity(entry: Entry): Promise<void> {
  try {
    await db().insert(activityLog).values(entry);
  } catch (error) {
    const name = error instanceof Error ? error.name : "unknown error";
    console.error("Could not write to activity_log:", name);
  }
}
