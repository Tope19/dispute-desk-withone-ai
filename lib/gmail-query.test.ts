import { expect, test } from "vitest";
import { buildGmailQuery } from "./gmail-query";

const chargedAt = new Date("2026-12-18T00:00:00Z");

test("limits the search to one customer, 30 days each way, and keywords", () => {
  const day = 86_400;
  const charged = chargedAt.getTime() / 1000;
  expect(buildGmailQuery("ada+shop@example.com", chargedAt)).toBe(
    "{from:ada+shop@example.com to:ada+shop@example.com} " +
      `after:${charged - 30 * day} before:${charged + 30 * day} ` +
      '{order receipt payment shipped dispatched "in transit" "on the way" ' +
      "delivery delivered tracking}",
  );
});

test.each(["", "a@b.com OR in:anywhere", "a@b.com} {subject:salary", "nobody"])(
  "refuses an address that could widen the search: %j",
  (email) => expect(buildGmailQuery(email, chargedAt)).toBeNull(),
);
