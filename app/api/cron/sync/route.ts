import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { syncCases } from "@/lib/cases";
import { env } from "@/lib/env";
import { countSuggestions } from "@/lib/evidence-store";
import { connectedUserIds } from "@/lib/user-store";

function isCron(header: string | null, secret: string): boolean {
  const actual = Buffer.from(header ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/**
 * Polls Stripe for every connected user, because Relay can't listen to an end
 * user's connection. Reads only; never saves or files.
 */
export async function GET(request: Request) {
  // Read the request first, or Next runs this at build time and keeps the reply.
  const authorization = request.headers.get("authorization");
  const secret = env().CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "cron_not_set_up" }, { status: 503 });
  }
  if (!isCron(authorization, secret)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  let synced = 0;
  let failed = 0;
  // One at a time, so one user's problem never stops the next.
  for (const userId of await connectedUserIds()) {
    try {
      await syncCases(userId);
      await countSuggestions(userId);
      synced += 1;
    } catch {
      failed += 1;
    }
  }
  return NextResponse.json({ synced, failed });
}
