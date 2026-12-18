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
    "We dispute the claim that this order was not received.\n\n" +
      'The charge of $89.00 for "Order #1042" was made by Ada on December 18, 2026.\n\n' +
      "The shipping emails below record the delivery status.",
  );
});

test("never mentions evidence the user left out", () => {
  expect(draftRebuttal({ ...input, fields: [] })).not.toContain("below");
});

test.each(["fraudulent", "subscription_canceled", "duplicate"])(
  "has its own opening for %s",
  (reason) => {
    expect(draftRebuttal({ ...input, reason })).not.toContain("charge is valid");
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
    "We believe this charge is valid.\n\nThe charge of $89.00 was made.",
  );
});
