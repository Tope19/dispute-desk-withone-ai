import "server-only";
import { desc, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";

/** Where the One SDK keeps its one string per user. */
export const userStore = {
  async saveUser(userId: string, reference: string) {
    const connection = { oneReference: reference, connectedAt: new Date() };
    await db()
      .insert(users)
      .values({ id: userId, ...connection })
      .onConflictDoUpdate({ target: users.id, set: connection });
  },
  async loadUser(userId: string) {
    const [user] = await db()
      .select({ reference: users.oneReference })
      .from(users)
      .where(eq(users.id, userId));
    return user?.reference ?? null;
  },
  async clearUser(userId: string) {
    await db()
      .update(users)
      .set({ oneReference: null })
      .where(eq(users.id, userId));
  },
};

export async function connectedUserIds(): Promise<string[]> {
  const rows = await db()
    .select({ id: users.id })
    .from(users)
    .where(isNotNull(users.oneReference));
  return rows.map(({ id }) => id);
}

/** One person can have several sessions, all with the same reference. */
export async function userIdsFor(reference: string): Promise<string[]> {
  const rows = await db()
    .select({ id: users.id })
    .from(users)
    .where(eq(users.oneReference, reference));
  return rows.map(({ id }) => id);
}

/** For scripts: whoever connected most recently. */
export async function latestUserId(): Promise<string | null> {
  const [user] = await db()
    .select({ id: users.id })
    .from(users)
    .where(isNotNull(users.oneReference))
    .orderBy(desc(users.connectedAt))
    .limit(1);
  return user?.id ?? null;
}
