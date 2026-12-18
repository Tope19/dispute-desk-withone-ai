import { NextResponse } from "next/server";
import { z } from "zod";
import { needsResponse } from "@/lib/case-display";
import { getCase } from "@/lib/cases";
import { saveEvidence } from "@/lib/evidence-store";
import { PROBLEM_STATUS, problemOf } from "@/lib/one-errors";
import { currentUserId } from "@/lib/session";

const bodySchema = z.object({
  messageIds: z.array(z.string().regex(/^[0-9a-f]+$/i)).max(20),
  rebuttal: z.string().max(5000),
});

/** Saves the user's selection and draft here. Nothing goes to Stripe. */
export async function PUT(
  request: Request,
  { params }: RouteContext<"/api/cases/[id]/evidence">,
) {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "revoked" }, { status: 401 });
  }
  const id = z.uuid().safeParse((await params).id);
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!id.success || !body.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  const item = await getCase(userId, id.data);
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!needsResponse(item.status)) {
    return NextResponse.json({ error: "closed" }, { status: 409 });
  }
  try {
    const messageIds = [...new Set(body.data.messageIds)];
    await saveEvidence(item, messageIds, body.data.rebuttal);
  } catch (error) {
    const problem = problemOf(error);
    const status = PROBLEM_STATUS[problem];
    return NextResponse.json({ error: problem }, { status });
  }
  return NextResponse.json({ saved: true });
}
