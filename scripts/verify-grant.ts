/**
 * Proves the One grant works, and that its fence holds. Connect in the
 * browser first, then: npm run verify:grant [userId]
 *
 * Prints outcomes only, never payloads.
 */
import { callOne, listConnections } from "@/lib/one";
import { BlockedByGrantError } from "@/lib/one-errors";
import { latestUserId } from "@/lib/user-store";

async function check(name: string, run: () => Promise<string>) {
  try {
    console.log(`PASS  ${name}: ${await run()}`);
  } catch (error) {
    process.exitCode = 1;
    const reason = error instanceof Error ? error.message : "unknown error";
    console.log(`FAIL  ${name}: ${reason}`);
  }
}

async function main() {
  const userId = process.argv[2] ?? (await latestUserId());
  if (!userId) throw new Error("Nobody has connected yet. Run the app first.");

  await check("listConnections returns Stripe and Gmail", async () => {
    const connections = await listConnections(userId);
    const platforms = connections.map(({ platform }) => platform);
    const summary = platforms.join(", ") || "none";
    if (!platforms.includes("stripe") || !platforms.includes("gmail")) {
      throw new Error(`got ${summary}`);
    }
    return summary;
  });

  await check("inside the grant: list Stripe disputes", async () => {
    await callOne(userId, "stripe", "listDisputes", { query: { limit: "1" } });
    return "ok";
  });

  await check("inside the grant: search Gmail", async () => {
    await callOne(userId, "gmail", "listMessages", {
      pathParams: { userId: "me" },
      query: { q: "subject:receipt newer_than:7d", maxResults: "1" },
    });
    return "ok";
  });

  await check("outside the grant: Gmail send is blocked", async () => {
    try {
      // The empty body is deliberate: if the fence ever failed, the request
      // would be rejected as invalid and still send nothing.
      await callOne(userId, "gmail", "sendEmail", { body: {} });
    } catch (error) {
      if (error instanceof BlockedByGrantError) {
        return `blockedByGrant, request ${error.requestId}`;
      }
      throw error;
    }
    throw new Error("NOT blocked by the grant");
  });
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
});
