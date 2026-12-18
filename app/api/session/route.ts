import { NextResponse } from "next/server";
import {
  createSession,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "@/lib/session";

/** Gives a new visitor a session, then sends them on to connect. */
export function GET(request: Request) {
  const response = NextResponse.redirect(
    new URL("/api/one/authorize", request.url),
  );
  response.cookies.set(SESSION_COOKIE, createSession(), sessionCookieOptions);
  return response;
}
