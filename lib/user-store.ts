import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

/**
 * Keeps One's per-user reference (an identifier, not a secret) in a local
 * file, so the app and `scripts/verify-grant.ts` share it. Development only:
 * the Drizzle `users` table replaces this file.
 */
const FILE = path.join(process.cwd(), ".data", "users.json");
const usersSchema = z.record(z.string(), z.string());

async function readUsers(): Promise<Record<string, string>> {
  try {
    return usersSchema.parse(JSON.parse(await readFile(FILE, "utf8")));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }
}

async function writeUsers(users: Record<string, string>): Promise<void> {
  await mkdir(path.dirname(FILE), { recursive: true });
  const temporary = `${FILE}.tmp`;
  await writeFile(temporary, JSON.stringify(users, null, 2));
  await rename(temporary, FILE);
}

export const userStore = {
  async saveUser(userId: string, reference: string) {
    // Re-inserted last, so the newest connection is always the last entry.
    const users = await readUsers();
    delete users[userId];
    await writeUsers({ ...users, [userId]: reference });
  },
  async loadUser(userId: string) {
    return (await readUsers())[userId] ?? null;
  },
  async clearUser(userId: string) {
    const users = await readUsers();
    delete users[userId];
    await writeUsers(users);
  },
};

export async function latestUserId(): Promise<string | null> {
  return Object.keys(await readUsers()).at(-1) ?? null;
}
