import { beforeEach, expect, test, vi } from "vitest";
import { POST } from "@/app/api/fence/route";
import { BlockedByGrantError, GrantRevokedError, OneCallError } from "./one-errors";

const mocks = vi.hoisted(() => ({ callOne: vi.fn(), currentUserId: vi.fn() }));
vi.mock("./one", () => ({ callOne: mocks.callOne }));
vi.mock("./session", () => ({ currentUserId: mocks.currentUserId }));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.currentUserId.mockResolvedValue("user-1");
});

test("reports One's block with its request id", async () => {
  mocks.callOne.mockRejectedValue(
    new BlockedByGrantError("gmail", "sendEmail", "req-1"),
  );
  expect(await (await POST()).json()).toEqual({
    blocked: true,
    status: 403,
    requestId: "req-1",
  });
});

test("sends an empty body, so no email could go out", async () => {
  mocks.callOne.mockResolvedValue({});
  expect(await (await POST()).json()).toEqual({ blocked: false });
  expect(mocks.callOne.mock.calls[0][3]).toEqual({ body: {} });
});

test("doesn't claim a block when the call failed some other way", async () => {
  mocks.callOne.mockRejectedValue(new OneCallError("gmail answered 400", 400));
  expect(await (await POST()).json()).toEqual({ error: "failed" });
  mocks.callOne.mockRejectedValue(new GrantRevokedError("gmail"));
  expect(await (await POST()).json()).toEqual({ error: "revoked" });
});
