import { beforeEach, expect, test, vi } from "vitest";
import { users } from "@/db/schema";
import { createTestDatabase } from "@/db/testing";
import { listCases, syncCases } from "./cases";
import { BlockedByGrantError, GrantRevokedError } from "./one-errors";

const callOne = vi.hoisted(() => vi.fn());
vi.mock("./one", () => ({ callOne }));
const database = await createTestDatabase();
vi.mock("@/db", () => ({ db: () => database }));

const USER = "user-1";
let replies: Record<string, unknown>;

beforeEach(async () => {
  await database.delete(users);
  await database.insert(users).values({ id: USER });
  replies = {
    listDisputes: { data: [dispute("dp_1")], has_more: false },
    retrieveCharge: {
      created: 1_797_600_000,
      description: "Order #1042",
      customer: "cus_1",
      receipt_email: null,
      billing_details: { name: null, email: null },
    },
    retrieveCustomer: { name: "Ada", email: "ada@example.com" },
  };
  callOne.mockReset();
  callOne.mockImplementation(async (_user, _app, action) => {
    if (replies[action] instanceof Error) throw replies[action];
    return replies[action];
  });
});

function dispute(id: string, status = "needs_response") {
  return {
    id,
    status,
    charge: "ch_1",
    amount: 4900,
    currency: "usd",
    reason: "fraudulent",
    evidence_details: { due_by: 1_798_329_599 },
    livemode: false,
  };
}

test("follows dispute to charge to customer", async () => {
  await syncCases(USER);
  expect(await listCases(USER)).toMatchObject([
    { disputeId: "dp_1", customerName: "Ada", customerEmail: "ada@example.com" },
  ]);
});

test("a second sync updates the case instead of adding one", async () => {
  await syncCases(USER);
  replies.listDisputes = { data: [dispute("dp_1", "won")], has_more: false };
  await syncCases(USER);
  expect(await listCases(USER)).toMatchObject([
    { status: "won", customerEmail: "ada@example.com" },
  ]);
  const charges = callOne.mock.calls.filter((call) => call[2] === "retrieveCharge");
  expect(charges).toHaveLength(1);
});

test("reads every page", async () => {
  callOne.mockResolvedValueOnce({ data: [dispute("dp_1")], has_more: true });
  replies.listDisputes = { data: [dispute("dp_2")], has_more: false };
  await syncCases(USER);
  expect(await listCases(USER)).toHaveLength(2);
  expect(callOne.mock.calls[1][3].query.starting_after).toBe("dp_1");
});

test("skips live disputes: test mode only", async () => {
  replies.listDisputes = {
    data: [dispute("dp_1"), { ...dispute("dp_live"), livemode: true }],
    has_more: false,
  };
  await syncCases(USER);
  expect(await listCases(USER)).toMatchObject([{ disputeId: "dp_1" }]);
});

test("keeps the case when the grant hides the customer", async () => {
  replies.retrieveCharge = new BlockedByGrantError("stripe", "retrieveCharge", "r");
  await syncCases(USER);
  expect(await listCases(USER)).toMatchObject([{ customerEmail: null }]);
});

test("a revoked grant stops the sync", async () => {
  replies.listDisputes = new GrantRevokedError("stripe");
  await expect(syncCases(USER)).rejects.toThrow(GrantRevokedError);
});

test("only ever reads from Stripe", async () => {
  await syncCases(USER);
  const actions = callOne.mock.calls.map((call) => call[2]);
  expect(actions).not.toContain("updateDispute");
});

test("lists open cases first, soonest deadline on top", async () => {
  const due = (id: string, due_by: number, status?: string) => ({
    ...dispute(id, status),
    evidence_details: { due_by },
  });
  replies.listDisputes = {
    data: [due("later", 300), due("lost", 100, "lost"), due("soon", 200), due("review", 400, "under_review")],
    has_more: false,
  };
  await syncCases(USER);
  const ids = (await listCases(USER)).map((item) => item.disputeId);
  expect(ids).toEqual(["soon", "later", "review", "lost"]);
});
