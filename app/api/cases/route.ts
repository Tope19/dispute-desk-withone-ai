import { NextResponse } from "next/server";
import { listCases, syncCases } from "@/lib/cases";
import { BlockedByGrantError, GrantRevokedError } from "@/lib/one-errors";
import { currentUserId } from "@/lib/session";

/** Syncs from Stripe, then lists the user's cases. */
export async function GET() {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "not_connected" }, { status: 401 });
  }
  try {
    await syncCases(userId);
  } catch (error) {
    if (error instanceof GrantRevokedError) {
      return NextResponse.json({ error: "grant_revoked" }, { status: 403 });
    }
    if (error instanceof BlockedByGrantError) {
      return NextResponse.json({ error: "blocked_by_grant" }, { status: 403 });
    }
    return NextResponse.json({ error: "sync_failed" }, { status: 502 });
  }
  return NextResponse.json({ cases: await listCases(userId) });
}
