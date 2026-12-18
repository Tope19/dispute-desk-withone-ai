import { beforeEach, expect, test, vi } from "vitest";
import { POST as file } from "@/app/api/cases/[id]/file/route";
import { POST as save } from "@/app/api/cases/[id]/save/route";
import { cases, evidenceItems, users } from "@/db/schema";
import { createTestDatabase } from "@/db/testing";
import { getCase, type Case } from "./cases";
import { confirmToken } from "./confirm-token";
import { listEvidence } from "./evidence-store";
import { BlockedByGrantError, GrantRevokedError } from "./one-errors";
import { evidenceFor } from "./sign-off";

const mocks = vi.hoisted(() => ({ callOne: vi.fn(), currentUserId: vi.fn() }));
vi.mock("./one", () => ({ callOne: mocks.callOne }));
vi.mock("./session", () => ({ currentUserId: mocks.currentUserId }));
vi.mock("./env", () => ({ env: () => ({ SESSION_SECRET: "test-secret" }) }));
const database = await createTestDatabase();
vi.mock("@/db", () => ({ db: () => database }));

const USER = "user-1";
let item: Case;
let liveStatus: string;
let livemode: boolean;

beforeEach(async () => {
  await database.delete(users);
  await database.insert(users).values({ id: USER });
  [item] = await database
    .insert(cases)
    .values({
      userId: USER,
      disputeId: "dp_1",
      chargeId: "ch_1",
      amount: 8900,
      currency: "usd",
      reason: "product_not_received",
      status: "needs_response",
      rebuttal: "The order arrived.",
    })
    .returning();
  await database.insert(evidenceItems).values({
    caseId: item.id,
    gmailMessageId: "a1",
    evidenceField: "customer_communication",
    excerpt: "Got it, thanks!",
    approvedAt: new Date(),
  });
  liveStatus = "needs_response";
  livemode = false;
  mocks.currentUserId.mockResolvedValue(USER);
  mocks.callOne.mockReset();
  mocks.callOne.mockImplementation(async (_user, _app, action, input) => ({
    status:
      action === "updateDispute" && input.body.submit
        ? "under_review"
        : liveStatus,
    livemode,
  }));
});

const token = async () => confirmToken(item.id, await evidenceFor(item));
const send = (route: typeof save | typeof file, body: unknown) =>
  route(
    new Request("http://localhost", {
      method: "POST",
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: item.id }) },
  );
const updates = () =>
  mocks.callOne.mock.calls
    .filter((call) => call[2] === "updateDispute")
    .map((call) => call[3]);

test("saving always sends submit: false, and keeps the excerpts", async () => {
  expect((await send(save, { token: await token() })).status).toBe(200);
  expect(updates()).toMatchObject([
    { body: { submit: false }, encoding: "form" },
  ]);
  expect(await getCase(USER, item.id)).toMatchObject({
    savedAt: expect.any(Date),
    filedAt: null,
  });
  expect((await listEvidence(item.id))[0].excerpt).toBe("Got it, thanks!");
});

test("filing sends submit: true, then deletes the excerpts", async () => {
  expect((await send(file, { token: await token() })).status).toBe(200);
  expect(updates()).toMatchObject([{ body: { submit: true } }]);
  expect(await getCase(USER, item.id)).toMatchObject({
    status: "under_review",
    filedAt: expect.any(Date),
  });
  expect((await listEvidence(item.id))[0].excerpt).toBeNull();
});

test("files nothing without a token", async () => {
  expect((await send(file, {})).status).toBe(400);
  expect((await send(file, { token: "guess" })).status).toBe(409);
  expect(mocks.callOne).not.toHaveBeenCalled();
});

test("files nothing when the draft changed after the review", async () => {
  const reviewed = await token();
  await database.update(cases).set({ rebuttal: "Something else" });
  expect((await send(file, { token: reviewed })).status).toBe(409);
  expect(updates()).toEqual([]);
});

test("files nothing when Stripe says it is already filed", async () => {
  liveStatus = "under_review";
  expect((await send(file, { token: await token() })).status).toBe(409);
  expect(updates()).toEqual([]);
});

test.each([
  ["saves", save],
  ["files", file],
])("never %s a live dispute", async (_name, route) => {
  livemode = true;
  expect((await send(route, { token: await token() })).status).toBe(502);
  expect(updates()).toEqual([]);
});

test("files nothing for another user", async () => {
  mocks.currentUserId.mockResolvedValue("user-2");
  expect((await send(file, { token: await token() })).status).toBe(404);
  expect(mocks.callOne).not.toHaveBeenCalled();
});

test.each([
  ["blocked", new BlockedByGrantError("stripe", "updateDispute", "r")],
  ["revoked", new GrantRevokedError("stripe")],
])("a %s grant loses nothing", async (code, error) => {
  mocks.callOne.mockRejectedValue(error);
  const response = await send(file, { token: await token() });
  expect(response.status).toBe(403);
  expect(await response.json()).toEqual({ error: code });
  expect(await getCase(USER, item.id)).toMatchObject({
    status: "needs_response",
    rebuttal: "The order arrived.",
    filedAt: null,
  });
  expect((await listEvidence(item.id))[0].excerpt).toBe("Got it, thanks!");
});
