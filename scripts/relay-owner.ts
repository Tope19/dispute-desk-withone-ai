/**
 * Prints the One reference of whoever connected last, for
 * RELAY_USER_REFERENCE. It is an identifier, not a secret.
 */
import { latestUserId, userStore } from "@/lib/user-store";

async function main() {
  const userId = await latestUserId();
  if (!userId) throw new Error("Nobody has connected yet. Run the app first.");
  console.log(await userStore.loadUser(userId));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
});
