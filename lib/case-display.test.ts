import { expect, test } from "vitest";
import { deadline, formatMoney, humanize, recovered } from "./case-display";

const now = new Date("2026-12-18T12:00:00Z");
const inHours = (hours: number) => new Date(now.getTime() + hours * 3_600_000);

test("turns urgent under 72 hours, not at 72", () => {
  expect(deadline(inHours(72), now)).toEqual({ label: "3d 0h left", urgent: false });
  expect(deadline(inHours(71.9), now)).toEqual({ label: "2d 23h left", urgent: true });
  expect(deadline(inHours(5), now).label).toBe("5h left");
  expect(deadline(inHours(0.5), now).label).toBe("Less than 1h left");
  expect(deadline(inHours(-1), now).label).toBe("Deadline passed");
});

test("formats amounts in the currency's smallest unit", () => {
  expect(formatMoney(4900, "usd")).toBe("$49.00");
  expect(formatMoney(4900, "jpy")).toBe("¥4,900");
});

test("adds up won disputes only, per currency", () => {
  expect(
    recovered([
      { status: "won", amount: 4900, currency: "usd" },
      { status: "won", amount: 100, currency: "usd" },
      { status: "won", amount: 2000, currency: "eur" },
      { status: "lost", amount: 9900, currency: "usd" },
    ]),
  ).toEqual(["$50.00", "€20.00"]);
});

test("humanizes Stripe's codes", () => {
  expect(humanize("product_not_received")).toBe("Product not received");
});
