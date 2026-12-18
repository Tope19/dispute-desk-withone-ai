import { NextResponse } from "next/server";
import { testFence } from "@/lib/fence";
import { PROBLEM_STATUS, problemOf } from "@/lib/one-errors";
import { currentUserId } from "@/lib/session";

/** Attempts a call outside the grant and reports what One said. */
export async function POST() {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "revoked" }, { status: 401 });
  }
  try {
    return NextResponse.json(await testFence(userId));
  } catch (error) {
    const problem = problemOf(error);
    const status = PROBLEM_STATUS[problem];
    return NextResponse.json({ error: problem }, { status });
  }
}
