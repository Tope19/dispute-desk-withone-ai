import { createHmac } from "node:crypto";
import { beforeEach, expect, test, vi } from "vitest";
import { GET as cron } from "@/app/api/cron/sync/route";
import { POST as relay } from "@/app/api/relay/stripe/route";
import { evidenceItems, relayEvents, users } from "@/db/schema";
import { createTestDatabase } from "@/db/testing";
import { casesVersion, listCases } from "./cases";
import { GrantRevokedError, OneCallError } from "./one-errors";

const SECRET = "r".repeat(32);
const CRON_SECRET = "c".repeat(32);
const mocks = vi.hoisted(() => ({
  callOne: vi.fn(),
  env: {} as Record<string, string | undefined>,
}));
vi.mock("./one", () => ({ callOne: mocks.callOne }));
vi.mock("./env", () => ({ env: () => mocks.env }));
const database = await createTestDatabase();
vi.mock("@/db", () => ({ db: () => database }));

const OWNER = "owner";
const OTHER = "other";
let status: string;
/** Set to make a user's Stripe calls fail. */
let failures: Record<string, Error>;

beforeEach(async () => {
  await database.delete(users);
  await database.delete(relayEvents);
  await database.insert(users).values([
    { id: OTHER, oneReference: "cu_other" },
    { id: OWNER, oneReference: "cu_owner" },
  ]);
  mocks.env = {
    RELAY_SIGNING_SECRET: SECRET,
    RELAY_USER_REFERENCE: "cu_owner",
    CRON_SECRET,
  };
  status = "needs_response";
  failures = {};
  mocks.callOne.mockReset();
  mocks.callOne.mockImplementation(async (userId, app, action) => {
    if (app === "stripe" && failures[userId]) throw failures[userId];
    const dispute = {
      id: "dp_1",
      status,
      charge: "ch_1",
      amount: 8900,
      currency: "usd",
      reason: "product_not_received",
      evidence_details: { due_by: 1_798_329_599 },
      livemode: false,
    };
    switch (action) {
      case "retrieveDispute":
        return dispute;
      case "listDisputes":
        return { data: [dispute], has_more: false };
      case "retrieveCharge":
        return {
          created: 1_797_600_000,
          description: "Order #1042",
          customer: null,
          receipt_email: null,
          billing_details: { name: "Ada", email: "ada@example.com" },
        };
      default:
        return {};
    }
  });
});

function event(id = "evt_1", eventType = "charge.dispute.created") {
  return {
    platform: "stripe",
    eventType,
    payload: { id, data: { object: { id: "dp_1", amount: 1 } } },
  };
}

const sign = (body: string) =>
  `sha256=${createHmac("sha256", SECRET).update(body).digest("hex")}`;

function deliver(content: unknown, signature?: string) {
  const body = JSON.stringify(content);
  return relay(
    new Request("http://localhost", {
      method: "POST",
      body,
      headers: { "x-relay-signature": signature ?? sign(body) },
    }),
  );
}

const runCron = (secret: string) =>
  cron(
    new Request("http://localhost", {
      headers: { authorization: `Bearer ${secret}` },
    }),
  );
const actions = () => mocks.callOne.mock.calls.map((call) => call[2]);

test("an event opens a case, with the facts read from Stripe", async () => {
  expect((await deliver(event())).status).toBe(200);
  expect(await listCases(OWNER)).toMatchObject([
    { disputeId: "dp_1", amount: 8900, customerEmail: "ada@example.com" },
  ]);
  expect(await listCases(OTHER)).toEqual([]);
});

test("events and cron never write to Stripe or tick an email", async () => {
  await deliver(event());
  await runCron(CRON_SECRET);
  expect(actions()).not.toContain("updateDispute");
  expect(await database.select().from(evidenceItems)).toEqual([]);
  expect(await listCases(OWNER)).toMatchObject([
    { rebuttal: null, savedAt: null, filedAt: null },
  ]);
});

test("a wrong or tampered signature does nothing", async () => {
  expect((await deliver(event(), "sha256=nope")).status).toBe(401);
  const other = sign(JSON.stringify(event("evt_2")));
  expect((await deliver(event(), other)).status).toBe(401);
  expect(mocks.callOne).not.toHaveBeenCalled();
});

test("a signed body in the wrong shape is refused", async () => {
  expect((await deliver({ hello: "world" })).status).toBe(400);
  expect((await deliver(event("evt_1", "charge.refunded"))).status).toBe(400);
});

test("answers 503 until it is set up", async () => {
  mocks.env = {};
  expect((await deliver(event())).status).toBe(503);
  expect((await runCron("undefined")).status).toBe(503);
});

test("a repeated event is handled once", async () => {
  await deliver(event());
  const calls = mocks.callOne.mock.calls.length;
  expect(await (await deliver(event())).json()).toEqual({ result: "duplicate" });
  expect(mocks.callOne).toHaveBeenCalledTimes(calls);
});

test("a failed event can be delivered again", async () => {
  failures[OWNER] = new OneCallError("Stripe is down", 502);
  expect((await deliver(event())).status).toBe(500);
  failures = {};
  expect(await (await deliver(event())).json()).toEqual({ result: "handled" });
  expect(await listCases(OWNER)).toHaveLength(1);
});

test("a revoked grant is not worth retrying", async () => {
  failures[OWNER] = new GrantRevokedError("stripe");
  expect((await deliver(event())).status).toBe(200);
  expect(await listCases(OWNER)).toEqual([]);
});

test("a closed dispute updates the case and its version", async () => {
  await deliver(event());
  const before = await casesVersion(OWNER);
  status = "won";
  await deliver(event("evt_2", "charge.dispute.closed"));
  expect(await listCases(OWNER)).toMatchObject([{ status: "won" }]);
  expect(await casesVersion(OWNER)).not.toBe(before);
});

test("cron needs its secret", async () => {
  expect((await runCron("wrong")).status).toBe(401);
  expect(mocks.callOne).not.toHaveBeenCalled();
});

test("cron carries on when one user's sync fails", async () => {
  failures[OTHER] = new GrantRevokedError("stripe");
  expect(await (await runCron(CRON_SECRET)).json()).toEqual({
    synced: 1,
    failed: 1,
  });
  expect(await listCases(OWNER)).toHaveLength(1);
});
