import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { needsResponse } from "./case-display";
import { getCase, type Case } from "./cases";
import { PROBLEM_STATUS, problemOf } from "./one-errors";
import { currentUserId } from "./session";
import { signOff } from "./sign-off";

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

/**
 * Wraps a route that changes a case: checks the session, the owner, that the
 * case is open and the body, then turns failures into a short code.
 */
export async function withOpenCase<T>(
  request: Request,
  params: Promise<{ id: string }>,
  schema: z.ZodType<T>,
  run: (item: Case, body: T) => Promise<Response>,
): Promise<Response> {
  const userId = await currentUserId();
  if (!userId) return fail("revoked", 401);
  const id = z.uuid().safeParse((await params).id);
  const body = schema.safeParse(await request.json().catch(() => null));
  if (!id.success || !body.success) return fail("invalid", 400);
  const item = await getCase(userId, id.data);
  if (!item) return fail("not_found", 404);
  if (!needsResponse(item.status)) return fail("closed", 409);
  try {
    return await run(item, body.data);
  } catch (error) {
    const problem = problemOf(error);
    return fail(problem, PROBLEM_STATUS[problem]);
  }
}

const tokenSchema = z.object({ token: z.string().min(1) });

/** The shared body of the save and file routes. */
export function handleSignOff(
  request: Request,
  params: Promise<{ id: string }>,
  options: { submit: boolean },
) {
  return withOpenCase(request, params, tokenSchema, async (item, { token }) => {
    const result = await signOff(item, token, options);
    return result === "done"
      ? NextResponse.json({ ok: true })
      : fail(result, 409);
  });
}
