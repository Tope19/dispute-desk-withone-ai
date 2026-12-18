import { OneConnectError } from "@withone/connect/server";
import { beforeEach, expect, test, vi } from "vitest";
import { activityLog, users } from "@/db/schema";
import { createTestDatabase } from "@/db/testing";
import { callOne, listConnections } from "./one";
import { ACTIONS } from "./one-actions";
import { BlockedByGrantError, GrantRevokedError, OneCallError } from "./one-errors";
import { userStore } from "./user-store";

const sdk = vi.hoisted(() => ({ listConnections: vi.fn(), runAction: vi.fn() }));
vi.mock("@withone/connect/server", async (original) => ({
  ...(await original<typeof import("@withone/connect/server")>()),
  createOneConnect: () => sdk,
}));
vi.mock("./env", () => ({ env: () => ({}) }));

const database = await createTestDatabase();
vi.mock("@/db", () => ({ db: () => database }));

const USER = "user-1";
const reply = { status: 200, ok: true, blockedByGrant: false, refusal: null };
const logged = () => database.select().from(activityLog);

beforeEach(async () => {
  vi.resetAllMocks();
  await database.delete(users);
  await userStore.saveUser(USER, "cu_1");
  sdk.listConnections.mockResolvedValue([
    { key: "gmail-key", platform: "gmail" },
    { key: "stripe-key", platform: "stripe" },
  ]);
});

test("runs the action on the right connection and returns its data", async () => {
  sdk.runAction.mockResolvedValue({ ...reply, data: { id: "dp_1" } });
  const input = { pathParams: { dispute: "dp_1" } };

  const data = await callOne(USER, "stripe", "retrieveDispute", input);

  expect(data).toEqual({ id: "dp_1" });
  expect(sdk.runAction).toHaveBeenCalledWith(
    USER,
    expect.objectContaining({
      ...input,
      connectionKey: "stripe-key",
      actionId: ACTIONS.stripe.retrieveDispute,
    }),
  );
});

test("logs the request id sent to One, and never the payload", async () => {
  sdk.runAction.mockResolvedValue({ ...reply, data: { snippet: "private" } });

  await callOne(USER, "gmail", "listMessages", { query: { q: "secret-query" } });

  const [entry] = await logged();
  expect(entry).toMatchObject({
    app: "gmail",
    action: "listMessages",
    outcome: "ok",
    requestId: sdk.runAction.mock.calls[0][1].headers["x-request-id"],
  });
  expect(JSON.stringify(entry)).not.toMatch(/private|secret-query/);
});

test("a call outside the grant becomes BlockedByGrantError", async () => {
  sdk.runAction.mockResolvedValue({
    ...reply,
    status: 403,
    ok: false,
    blockedByGrant: true,
    refusal: "grant",
  });

  await expect(callOne(USER, "gmail", "sendEmail")).rejects.toThrow(
    BlockedByGrantError,
  );
  expect((await logged())[0]).toMatchObject({
    action: "sendEmail",
    outcome: "blocked",
  });
});

test("the provider's own 403 is not treated as a blocked grant", async () => {
  sdk.runAction.mockResolvedValue({ ...reply, status: 403, ok: false });

  await expect(callOne(USER, "stripe", "listDisputes")).rejects.toMatchObject({
    name: "OneCallError",
    status: 403,
  });
  expect((await logged())[0]).toMatchObject({ outcome: "error" });
});

test("a revoked grant becomes GrantRevokedError", async () => {
  sdk.listConnections.mockRejectedValue(
    new OneConnectError("reconnect_required", "revoked"),
  );

  await expect(listConnections(USER)).rejects.toThrow(GrantRevokedError);
  await expect(callOne(USER, "stripe", "listDisputes")).rejects.toThrow(
    GrantRevokedError,
  );
});

test("an app missing from the grant becomes GrantRevokedError", async () => {
  sdk.listConnections.mockResolvedValue([]);

  await expect(callOne(USER, "gmail", "getMessage")).rejects.toThrow(
    GrantRevokedError,
  );
  expect(sdk.runAction).not.toHaveBeenCalled();
});

test("an unexpected failure is logged without its message", async () => {
  sdk.runAction.mockRejectedValue(new Error("contains private details"));

  await expect(callOne(USER, "stripe", "listDisputes")).rejects.toThrow(
    OneCallError,
  );
  expect(JSON.stringify(await logged())).not.toContain("private details");
});
