import { expect, test } from "vitest";
import {
  claimOf,
  deadline,
  formatMoney,
  humanize,
  moneyByStage,
} from "./case-display";

const now = new Date("2026-12-18T12:00:00Z");
const inHours = (hours: number) => new Date(now.getTime() + hours * 3_600_000);

test("turns urgent under 72 hours, not at 72", () => {
  expect(deadline(inHours(72), now)).toEqual({
    label: "3d 0h left",
    urgent: false,
  });
  expect(deadline(inHours(71.9), now)).toEqual({
    label: "2d 23h left",
    urgent: true,
  });
  expect(deadline(inHours(5), now).label).toBe("5h left");
  expect(deadline(inHours(0.5), now).label).toBe("Less than 1h left");
  expect(deadline(inHours(-1), now).label).toBe("Deadline passed");
});

test("formats amounts in the currency's smallest unit", () => {
  expect(formatMoney(4900, "usd")).toBe("$49.00");
  expect(formatMoney(4900, "jpy")).toBe("¥4,900");
});

test("adds up disputed money by stage, per currency", () => {
  const [usd, eur] = moneyByStage([
    { status: "needs_response", amount: 4900, currency: "usd" },
    { status: "under_review", amount: 12900, currency: "usd" },
    { status: "won", amount: 100, currency: "usd" },
    { status: "lost", amount: 3000, currency: "usd" },
    { status: "warning_closed", amount: 777, currency: "usd" },
    { status: "won", amount: 2000, currency: "eur" },
  ]);
  expect(usd.stages.map(({ amount }) => amount)).toEqual([
    4900, 12900, 100, 3000,
  ]);
  // An inquiry that closed never took any money.
  expect(usd.total).toBe(20900);
  expect(eur).toMatchObject({ currency: "eur", total: 2000 });
});

test("humanizes Stripe's codes", () => {
  expect(humanize("product_not_received")).toBe("Product not received");
});

test("says what happened in a plain sentence", () => {
  const ada = { customerName: "Ada", customerEmail: null };
  expect(claimOf({ ...ada, reason: "product_not_received" })).toBe(
    "Ada says it never arrived",
  );
  expect(
    claimOf({ customerName: null, customerEmail: null, reason: "brand_new" }),
  ).toBe("A customer wants their money back");
});
