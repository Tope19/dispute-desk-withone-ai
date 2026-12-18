import { handleSignOff } from "@/lib/case-request";

/** Files the evidence for good. Only the confirm dialog calls this. */
export function POST(
  request: Request,
  { params }: RouteContext<"/api/cases/[id]/file">,
) {
  return handleSignOff(request, params, { submit: true });
}
