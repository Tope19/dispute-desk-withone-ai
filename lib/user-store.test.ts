import { expect, test, vi } from "vitest";
import { createTestDatabase } from "@/db/testing";
import { latestUserId, userStore } from "./user-store";

const database = await createTestDatabase();
vi.mock("@/db", () => ({ db: () => database }));

test("keeps one reference per user, and replaces it on reconnect", async () => {
  expect(await userStore.loadUser("user-1")).toBeNull();

  await userStore.saveUser("user-1", "cu_1");
  await userStore.saveUser("user-1", "cu_2");
  expect(await userStore.loadUser("user-1")).toBe("cu_2");
  expect(await latestUserId()).toBe("user-1");

  await userStore.clearUser("user-1");
  expect(await userStore.loadUser("user-1")).toBeNull();
  expect(await latestUserId()).toBeNull();
});
