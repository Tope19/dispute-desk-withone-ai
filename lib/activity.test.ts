import { expect, test, vi } from "vitest";
import { groupActivity, type Activity } from "./activity";

vi.mock("@/db", () => ({ db: vi.fn() }));

const call = (id: string, action: string, outcome: Activity["outcome"] = "ok") =>
  ({ id, app: "stripe", action, outcome }) as Activity;

test("folds repeats, but shows every blocked call", () => {
  const groups = groupActivity([
    call("5", "listDisputes"),
    call("4", "listDisputes"),
    call("3", "updateDispute", "blocked"),
    call("2", "updateDispute", "blocked"),
    call("1", "listDisputes"),
  ]);
  expect(groups.map(({ latest, count }) => [latest.id, count])).toEqual([
    ["5", 3],
    ["3", 1],
    ["2", 1],
  ]);
});
