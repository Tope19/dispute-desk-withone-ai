import { expect, test } from "vitest";
import { describeGrant } from "./grant";
import { ACTIONS } from "./one-actions";

const stripe = (connections: Parameters<typeof describeGrant>[0]) =>
  describeGrant(connections).find(({ app }) => app === "stripe")!;
const allowed = (connections: Parameters<typeof describeGrant>[0]) =>
  stripe(connections)
    .actions.filter((action) => action.allowed)
    .map(({ label }) => label);

test("shows which requested actions a custom grant leaves out", () => {
  const actions = [{ actionId: ACTIONS.stripe.listDisputes.actionId }];
  const access = { policy: "actions" as const, actions };
  expect(allowed([{ platform: "stripe", access }])).toEqual(["See your cases"]);
  expect(stripe([{ platform: "stripe", access }]).actions).toContainEqual({
    label: "Add your proof to a case",
    allowed: false,
  });
});

test("a read-only level allows reads, not the update", () => {
  const access = {
    policy: "methods" as const,
    methods: ["GET"],
    access: ["read"],
  };
  expect(allowed([{ platform: "stripe", access }])).toHaveLength(4);
  expect(allowed([{ platform: "stripe", access }])).not.toContain("Add your proof to a case");
});

test("an app missing from the grant allows nothing", () => {
  expect(stripe([]).connected).toBe(false);
  expect(allowed([])).toEqual([]);
});

test("never lists sending email as something we asked for", () => {
  expect(JSON.stringify(describeGrant([]))).not.toMatch(/send/i);
});
