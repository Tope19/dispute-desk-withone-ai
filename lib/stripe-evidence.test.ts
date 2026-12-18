import { expect, test } from "vitest";
import { buildStripeEvidence } from "./stripe-evidence";

const details = {
  customerName: "Ada",
  customerEmail: "ada@example.com",
  description: "Order #1042",
  rebuttal: "  The order arrived.  ",
};

test("groups excerpts under headings in the free-text field", () => {
  const evidence = buildStripeEvidence(details, [
    { evidenceField: "customer_communication", excerpt: "Got it, thanks!" },
    { evidenceField: "shipping_documentation", excerpt: "Tracking: 1Z" },
  ]);
  expect(evidence).toEqual({
    customer_name: "Ada",
    customer_email_address: "ada@example.com",
    product_description: "Order #1042",
    uncategorized_text:
      "The order arrived.\n\n" +
      "Customer communication (email excerpts):\n- Got it, thanks!\n\n" +
      "Shipping documentation (email excerpts):\n- Tracking: 1Z",
  });
});

test("leaves out missing details and deleted excerpts", () => {
  const unknown = { customerName: null, customerEmail: null, description: null };
  expect(
    buildStripeEvidence({ ...unknown, rebuttal: "Response" }, [
      { evidenceField: "receipt", excerpt: null },
    ]),
  ).toEqual({ uncategorized_text: "Response" });
});
