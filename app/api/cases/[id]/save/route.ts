import { handleSignOff } from "@/lib/case-request";

/** Stores the evidence on the dispute without submitting it. */
export function POST(
  request: Request,
  { params }: RouteContext<"/api/cases/[id]/save">,
) {
  return handleSignOff(request, params, { submit: false });
}
