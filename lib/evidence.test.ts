import { expect, test } from "vitest";
import { evidenceFieldFor, involves, type Email } from "./evidence";

const CUSTOMER = "ada@example.com";
const email = (overrides: Partial<Email>): Email => ({
  id: "m1",
  from: "Shop <shop@example.com>",
  to: "Ada <ada@example.com>",
  subject: "",
  date: "2026-12-18T00:00:00.000Z",
  snippet: "",
  ...overrides,
});

test.each([
  ["Order confirmation #1042", "receipt"],
  ["Your order has shipped", "shipping_documentation"],
  ["Tracking number inside", "shipping_documentation"],
  ["Payment received", "receipt"],
  ["Your order is in transit", "shipping_documentation"],
  ["Your order is on its way", "shipping_documentation"],
  ["Delivery confirmed", "shipping_documentation"],
  ["A question for you", "customer_communication"],
])("%s is %s", (subject, field) => {
  expect(evidenceFieldFor(email({ subject }), CUSTOMER)).toBe(field);
});

test("a confirmation that mentions delivery is still a receipt", () => {
  const confirmed = email({
    subject: "Order confirmed",
    snippet: "It will be delivered in 3 days.",
  });
  expect(evidenceFieldFor(confirmed, CUSTOMER)).toBe("receipt");
});

test("anything the customer wrote is customer communication", () => {
  const reply = email({
    from: "Ada <Ada@Example.com>",
    subject: "Re: Your order has shipped",
  });
  expect(evidenceFieldFor(reply, CUSTOMER)).toBe("customer_communication");
});

test("involves matches the exact address only", () => {
  expect(involves(email({}), CUSTOMER)).toBe(true);
  expect(involves(email({ to: "x@y.com, ada@example.com" }), CUSTOMER)).toBe(true);
  expect(involves(email({ to: "not-ada@example.com" }), CUSTOMER)).toBe(false);
  expect(involves(email({ to: '"ada@example.com" <x@y.com>' }), CUSTOMER)).toBe(false);
});
