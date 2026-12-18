import { expect, test } from "vitest";
import { draftRebuttal, type RebuttalInput } from "./rebuttal";

const input: RebuttalInput = {
  reason: "product_not_received",
  amount: "$89.00",
  customerName: "Ada",
  chargedOn: "December 18, 2026",
  description: "Order #1042",
  fields: ["shipping_documentation"],
};

test("drafts for product_not_received with the ticked evidence", () => {
  expect(draftRebuttal(input)).toBe(
    "The customer says this order never arrived. We disagree.\n\n" +
      'The payment of $89.00 for "Order #1042" was made by Ada on December 18, 2026.\n\n' +
      "The delivery emails below show what happened to the order.",
  );
});

test("never mentions evidence the user left out", () => {
  expect(draftRebuttal({ ...input, fields: [] })).not.toContain("below");
});

test.each(["fraudulent", "subscription_canceled", "duplicate"])(
  "has its own opening for %s",
  (reason) => {
    expect(draftRebuttal({ ...input, reason })).not.toContain("payment is correct");
  },
);

test("copes with an unknown reason and missing details", () => {
  const draft = draftRebuttal({
    ...input,
    reason: "something_new",
    customerName: null,
    chargedOn: null,
    description: null,
    fields: [],
  });
  expect(draft).toBe(
    "We believe this payment is correct.\n\nThe payment of $89.00 was made.",
  );
});
