import { NextResponse } from "next/server";
import { z } from "zod";
import { withOpenCase } from "@/lib/case-request";
import { saveEvidence } from "@/lib/evidence-store";

const bodySchema = z.object({
  messageIds: z.array(z.string().regex(/^[0-9a-f]+$/i)).max(20),
  rebuttal: z.string().trim().min(1).max(5000),
});

/** Saves the user's selection and draft here. Nothing goes to Stripe. */
export function PUT(
  request: Request,
  { params }: RouteContext<"/api/cases/[id]/evidence">,
) {
  return withOpenCase(request, params, bodySchema, async (item, body) => {
    await saveEvidence(item, [...new Set(body.messageIds)], body.rebuttal);
    return NextResponse.json({ ok: true });
  });
}
