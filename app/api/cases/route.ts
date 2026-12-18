import { NextResponse } from "next/server";
import { listCases, syncCases } from "@/lib/cases";
import { PROBLEM_STATUS, problemOf } from "@/lib/one-errors";
import { currentUserId } from "@/lib/session";

/** Syncs from Stripe, then lists the user's cases. */
export async function GET() {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "revoked" }, { status: 401 });
  }
  try {
    await syncCases(userId);
  } catch (error) {
    const problem = problemOf(error);
    const status = PROBLEM_STATUS[problem];
    return NextResponse.json({ error: problem }, { status });
  }
  return NextResponse.json({ cases: await listCases(userId) });
}
