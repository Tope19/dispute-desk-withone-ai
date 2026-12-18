import { beforeEach, expect, test, vi } from "vitest";
import { cases, users } from "@/db/schema";
import { createTestDatabase } from "@/db/testing";
import { getCase, type Case } from "./cases";
import {
  countSuggestions,
  listEvidence,
  saveEvidence,
  suggestEvidence,
} from "./evidence-store";

const callOne = vi.hoisted(() => vi.fn());
vi.mock("./one", () => ({ callOne }));
const database = await createTestDatabase();
vi.mock("@/db", () => ({ db: () => database }));

const USER = "user-1";
let item: Case;

const message = (id: string, to: string, snippet = "It&#39;s on the way") => ({
  id,
  internalDate: "1797600000000",
  snippet,
  payload: {
    headers: [
      { name: "From", value: "Shop <shop@example.com>" },
      { name: "To", value: to },
      { name: "Subject", value: "Your order has shipped" },
    ],
  },
});
const inbox: Record<string, unknown> = {
  a1: message("a1", "ada@example.com"),
  b2: message("b2", "someone-else@example.com"),
};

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
      customerEmail: "ada@example.com",
      chargedAt: new Date("2026-12-18T00:00:00Z"),
    })
    .returning();
  callOne.mockReset();
  callOne.mockImplementation(async (_user, _app, action, input) =>
    action === "listMessages"
      ? { messages: [{ id: "a1" }] }
      : inbox[input.pathParams.id],
  );
});

test("suggests emails without storing or selecting anything", async () => {
  const [suggestion] = await suggestEvidence(item);
  expect(suggestion).toMatchObject({
    id: "a1",
    field: "shipping_documentation",
    snippet: "It's on the way",
  });
  expect(await listEvidence(item.id)).toEqual([]);
});

test("counts ahead of time, once, keeping only the number", async () => {
  await countSuggestions(USER);
  expect(await getCase(USER, item.id)).toEqual({ ...item, suggestionCount: 1 });
  expect(await listEvidence(item.id)).toEqual([]);
  const calls = callOne.mock.calls.length;
  await countSuggestions(USER);
  expect(callOne).toHaveBeenCalledTimes(calls);
});

test("never asks Gmail for a message body", async () => {
  await suggestEvidence(item);
  await saveEvidence(item, ["a1"], "");
  const reads = callOne.mock.calls.filter((call) => call[2] === "getMessage");
  expect(reads).toHaveLength(2);
  for (const read of reads) expect(read[3].query.format).toBe("metadata");
});

test("doesn't search at all without a customer email", async () => {
  expect(await suggestEvidence({ ...item, customerEmail: null })).toEqual([]);
  expect(callOne).not.toHaveBeenCalled();
});

test("stores the ticked excerpt and the draft", async () => {
  await saveEvidence(item, ["a1"], "My response");
  expect(await listEvidence(item.id)).toMatchObject([
    { gmailMessageId: "a1", excerpt: "It's on the way" },
  ]);
  expect((await getCase(USER, item.id))?.rebuttal).toBe("My response");
});

test("unticking removes the stored excerpt", async () => {
  await saveEvidence(item, ["a1"], "");
  await saveEvidence(item, [], "");
  expect(await listEvidence(item.id)).toEqual([]);
});

test("refuses an email that doesn't involve the customer", async () => {
  await expect(saveEvidence(item, ["a1", "b2"], "")).rejects.toThrow();
  expect(await listEvidence(item.id)).toEqual([]);
});

test("a case can't be read by another user", async () => {
  expect(await getCase("user-2", item.id)).toBeNull();
});
