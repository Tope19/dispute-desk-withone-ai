import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { handleRelayEvent, isSigned, relayEventSchema } from "@/lib/relay";

/** Receives dispute events from One Relay. See scripts/relay-setup.md. */
export async function POST(request: Request) {
  const { RELAY_SIGNING_SECRET, RELAY_USER_REFERENCE } = env();
  if (!RELAY_SIGNING_SECRET || !RELAY_USER_REFERENCE) {
    return NextResponse.json({ error: "relay_not_set_up" }, { status: 503 });
  }
  const body = await request.text();
  const signature = request.headers.get("x-relay-signature");
  if (!isSigned(body, signature, RELAY_SIGNING_SECRET)) {
    return NextResponse.json({ error: "bad_signature" }, { status: 401 });
  }
  const event = relayEventSchema.safeParse(parseJson(body));
  if (!event.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  try {
    const result = await handleRelayEvent(event.data, RELAY_USER_REFERENCE);
    return NextResponse.json({ result });
  } catch {
    return NextResponse.json({ error: "try_again" }, { status: 500 });
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
