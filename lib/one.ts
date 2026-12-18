import "server-only";
import { createOneConnectRoutes } from "@withone/connect/next";
import {
  createOneConnect,
  OneConnectError,
  type OneConnectClient,
  type ReachableConnection,
  type RunActionInput,
  type RunActionResult,
} from "@withone/connect/server";
import { io } from "next/cache";
import { cache } from "react";
import { logActivity } from "./activity";
import { env } from "./env";
import { ACTIONS, type Action, type ActionRoute, type App } from "./one-actions";
import { BlockedByGrantError, GrantRevokedError, OneCallError } from "./one-errors";
import { currentUserId } from "./session";
import { userStore } from "./user-store";

/** The only file that talks to One. Everything else uses these exports. */

export type ActionInput = Pick<
  RunActionInput,
  "pathParams" | "query" | "body" | "encoding"
>;

const GRANT_GONE = ["not_connected", "reconnect_required", "refresh_failed"];

let client: OneConnectClient | undefined;

function one(): OneConnectClient {
  return (client ??= createOneConnect({
    mode: "key",
    clientId: env().ONE_CLIENT_ID,
    clientSecret: env().ONE_CLIENT_SECRET,
    connectKey: env().ONE_CONNECT_KEY,
    redirectUri: env().ONE_REDIRECT_URI,
    permissionSet: env().ONE_PERMISSION_SET,
    userStore,
  }));
}

/** Reads the grant once per page render. One still checks it on every call. */
const readGrant = cache((userId: string) => one().listConnections(userId));

/** Serves /api/one/authorize and /api/one/callback. */
export function handleConnectRoute(request: Request): Promise<Response> {
  return createOneConnectRoutes(one(), {
    identifyUser: currentUserId,
    signInUrl: "/api/session",
    onComplete: ({ result }) => {
      if (result.outcome === "failed") {
        console.error("One Connect failed:", result.message);
      }
    },
  }).GET(request);
}

/** Whether this user has ever connected. A revoke shows up on the next call. */
export async function isConnected(userId: string): Promise<boolean> {
  return (await userStore.loadUser(userId)) !== null;
}

/** Turns the SDK's errors into ours. Messages are safe to log. */
function toAppError(error: unknown, app: string): Error {
  if (!(error instanceof OneConnectError)) {
    return new OneCallError("The call to One failed");
  }
  return GRANT_GONE.includes(error.code)
    ? new GrantRevokedError(app)
    : new OneCallError(`One could not run the call (${error.code})`, error.status);
}

/** The live grant: each connected app and what it allows. */
export async function listConnections(
  userId: string,
): Promise<ReachableConnection[]> {
  const entry = { userId, app: "one", action: "listConnections" };
  try {
    const connections = await readGrant(userId);
    await logActivity({ ...entry, outcome: "ok", message: "Read the grant" });
    return connections;
  } catch (cause) {
    const error = toAppError(cause, "one");
    await logActivity({ ...entry, outcome: "error", message: error.message });
    throw error;
  }
}

/**
 * Runs one action within the user's grant, logs it, and returns the
 * provider's data. Throws BlockedByGrantError, GrantRevokedError or
 * OneCallError.
 */
export async function callOne<A extends App>(
  userId: string,
  app: A,
  action: Action<A>,
  input: ActionInput = {},
): Promise<unknown> {
  // Waits for a real request: a prerender or prefetch must never call One.
  await io();
  const requestId = crypto.randomUUID();
  const log = (outcome: "ok" | "blocked" | "error", message: string) =>
    logActivity({ userId, app, action, outcome, requestId, message });

  let result: RunActionResult;
  try {
    const connections = await readGrant(userId);
    const connection = connections.find(({ platform }) => platform === app);
    if (!connection) throw new GrantRevokedError(app);
    result = await one().runAction(userId, {
      ...input,
      connectionKey: connection.key,
      ...(ACTIONS[app][action] as ActionRoute),
      headers: { "x-request-id": requestId },
    });
  } catch (cause) {
    const error =
      cause instanceof GrantRevokedError ? cause : toAppError(cause, app);
    await log("error", error.message);
    throw error;
  }

  if (result.blockedByGrant) {
    await log("blocked", "Outside the grant");
    throw new BlockedByGrantError(app, action, requestId);
  }
  if (!result.ok) {
    const source = result.refusal ? "One" : app;
    const message = `${source} answered ${result.status}`;
    await log("error", message);
    throw new OneCallError(message, result.status);
  }
  await log("ok", `${app} answered ${result.status}`);
  return result.data;
}
