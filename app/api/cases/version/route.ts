import { NextResponse } from "next/server";
import { casesVersion } from "@/lib/cases";
import { currentUserId } from "@/lib/session";

/** Cheap enough to poll: one query, and no calls to One. */
export async function GET() {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "revoked" }, { status: 401 });
  }
  return NextResponse.json({ version: await casesVersion(userId) });
}
