import "server-only";
import { createOneConnectRoutes } from "@withone/connect/next";
import {
  createOneConnect,
  type OneConnectClient,
  type RunActionInput,
  type RunActionResult,
} from "@withone/connect/server";
import { z } from "zod";
import { currentUserId } from "./session";
import { userStore } from "./user-store";

/** The only file that talks to One. Everything else uses these exports. */

const envSchema = z.object({
  ONE_CLIENT_ID: z.string().min(1),
  ONE_CLIENT_SECRET: z.string().min(1),
  ONE_CONNECT_KEY: z.string().min(1),
  ONE_REDIRECT_URI: z.url(),
  ONE_PERMISSION_SET: z.string().min(1),
});

let client: OneConnectClient | undefined;

// Created on first use, so the app builds without One's secrets.
function one(): OneConnectClient {
  if (client) return client;
  const env = envSchema.safeParse(process.env);
  if (!env.success) {
    // Names only: never print the values.
    const names = env.error.issues.map((issue) => issue.path.join("."));
    throw new Error(`Missing or invalid env: ${names.join(", ")}`);
  }
  client = createOneConnect({
    mode: "key",
    clientId: env.data.ONE_CLIENT_ID,
    clientSecret: env.data.ONE_CLIENT_SECRET,
    connectKey: env.data.ONE_CONNECT_KEY,
    redirectUri: env.data.ONE_REDIRECT_URI,
    permissionSet: env.data.ONE_PERMISSION_SET,
    userStore,
  });
  return client;
}

export type App = "stripe" | "gmail";
export type ActionInput = Omit<RunActionInput, "connectionKey" | "actionId">;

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

export function listConnections(userId: string) {
  return one().listConnections(userId);
}

/** Runs one action within the user's grant. One enforces the grant. */
export async function callOne(
  userId: string,
  app: App,
  actionId: string,
  input: ActionInput = {},
): Promise<RunActionResult> {
  const connections = await listConnections(userId);
  const connection = connections.find(({ platform }) => platform === app);
  if (!connection) throw new Error(`This user has not granted ${app}`);
  return one().runAction(userId, {
    ...input,
    connectionKey: connection.key,
    actionId,
  });
}
