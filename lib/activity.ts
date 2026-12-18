import "server-only";
import { desc, eq } from "drizzle-orm";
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

export type Activity = typeof activityLog.$inferSelect;

export function recentActivity(userId: string, limit = 60): Promise<Activity[]> {
  return db()
    .select()
    .from(activityLog)
    .where(eq(activityLog.userId, userId))
    .orderBy(desc(activityLog.createdAt))
    .limit(limit);
}

export type ActivityGroup = { latest: Activity; count: number };

/** Folds repeats of a call into its latest. Blocked and failed stay separate. */
export function groupActivity(entries: Activity[]): ActivityGroup[] {
  const groups = new Map<string, ActivityGroup>();
  for (const entry of entries) {
    const key =
      entry.outcome === "ok" ? `${entry.app}:${entry.action}` : entry.id;
    const group = groups.get(key);
    if (group) group.count += 1;
    else groups.set(key, { latest: entry, count: 1 });
  }
  return [...groups.values()];
}
