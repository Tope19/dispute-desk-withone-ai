import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * An anonymous signed-cookie session. One's hosted page establishes who the
 * person is; this only ties a browser to the grant it created.
 */
export const SESSION_COOKIE = "dd_session";

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
} as const;

function sign(userId: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set");
  return createHmac("sha256", secret).update(userId).digest("base64url");
}

export function createSession(): string {
  const userId = randomUUID();
  return `${userId}.${sign(userId)}`;
}

/** The user id inside a session cookie, or null when it was not signed by us. */
function readSession(cookie: string | undefined): string | null {
  const [userId, signature] = cookie?.split(".") ?? [];
  if (!userId || !signature) return null;
  const actual = Buffer.from(signature);
  const expected = Buffer.from(sign(userId));
  return actual.length === expected.length && timingSafeEqual(actual, expected)
    ? userId
    : null;
}

/** The signed-in user's id, in pages and route handlers. */
export async function currentUserId(): Promise<string | null> {
  return readSession((await cookies()).get(SESSION_COOKIE)?.value);
}
