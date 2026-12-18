/**
 * Proves the One grant works, and that its fence holds. Connect in the
 * browser first, then: npm run verify:grant [userId]
 *
 * Prints outcomes only, never payloads.
 */
import { callOne, listConnections, type App } from "../lib/one";
import { latestUserId } from "../lib/user-store";

// Gmail "Send Email". Dispute Desk never asks for it.
const GMAIL_SEND = "conn_mod_def::GGXAjWkZO8U::uMc1LQIHTTKzeMm3rLL5gQ";

type Connections = Awaited<ReturnType<typeof listConnections>>;

/** A custom grant names its actions, so their ids can be read from it. */
function grantedActionId(connections: Connections, app: App, title: RegExp) {
  const access = connections.find(({ platform }) => platform === app)?.access;
  const actions = access?.policy === "actions" ? access.actions : [];
  const action = actions.find((candidate) => title.test(candidate.title));
  if (!action) throw new Error(`${app}: the grant has no action ${title}`);
  return action.actionId;
}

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

  let connections: Connections = [];

  await check("listConnections returns Stripe and Gmail", async () => {
    connections = await listConnections(userId);
    const platforms = connections.map(({ platform }) => platform);
    const summary = platforms.join(", ") || "none";
    if (!platforms.includes("stripe") || !platforms.includes("gmail")) {
      throw new Error(`got ${summary}`);
    }
    return summary;
  });

  await check("inside the grant: list Stripe disputes", async () => {
    const action = grantedActionId(connections, "stripe", /^List Disputes$/);
    const reply = await callOne(userId, "stripe", action, {
      query: { limit: "1" },
    });
    if (!reply.ok) throw new Error(`status ${reply.status}`);
    return `status ${reply.status}`;
  });

  await check("inside the grant: search Gmail", async () => {
    const action = grantedActionId(
      connections,
      "gmail",
      /^List a User.s Gmail Messages$/,
    );
    const reply = await callOne(userId, "gmail", action, {
      pathParams: { userId: "me" },
      query: { q: "subject:receipt newer_than:7d", maxResults: "1" },
    });
    if (!reply.ok) throw new Error(`status ${reply.status}`);
    return `status ${reply.status}`;
  });

  await check("outside the grant: Gmail send is blocked", async () => {
    // The empty body is deliberate: if the fence ever failed, the request
    // would be rejected as invalid and still send nothing.
    const reply = await callOne(userId, "gmail", GMAIL_SEND, { body: {} });
    if (!reply.blockedByGrant) {
      throw new Error(`NOT blocked by the grant (status ${reply.status})`);
    }
    return `status ${reply.status}, blockedByGrant: true`;
  });
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
});
