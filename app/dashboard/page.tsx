import { Suspense } from "react";
import { CaseList } from "@/components/case-list";
import { ConnectApps } from "@/components/connect-apps";
import { recovered } from "@/lib/case-display";
import { listCases, syncCases } from "@/lib/cases";
import { BlockedByGrantError, GrantRevokedError } from "@/lib/one-errors";
import { currentUserId } from "@/lib/session";

/** Syncs, and says what went wrong instead of throwing. */
async function trySync(userId: string) {
  try {
    await syncCases(userId);
    return null;
  } catch (error) {
    if (error instanceof GrantRevokedError) return "revoked";
    if (error instanceof BlockedByGrantError) return "blocked";
    return "failed";
  }
}

const NOTICES = {
  blocked:
    "Your One grant doesn't let Dispute Desk read disputes, so this list may be out of date.",
  failed: "We couldn't reach Stripe, so this list may be out of date.",
};

async function Cases() {
  const userId = await currentUserId();
  const problem = userId ? await trySync(userId) : "revoked";
  if (!userId || problem === "revoked") {
    return (
      <section className="flex flex-col items-start gap-4">
        <p>Connect Stripe and Gmail to see your disputes.</p>
        <ConnectApps connected={false} />
      </section>
    );
  }

  const cases = await listCases(userId);
  const totals = recovered(cases);
  return (
    <>
      <section>
        <h2 className="text-sm opacity-70">Recovered so far</h2>
        <p className="text-3xl font-semibold tabular-nums">
          {totals.join(" + ") || "Nothing yet"}
        </p>
      </section>
      {problem && <p role="status">{NOTICES[problem]}</p>}
      <CaseList cases={cases} now={new Date()} />
    </>
  );
}

export default function Dashboard() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 p-6">
      <h1 className="text-2xl font-semibold tracking-tight">Disputes</h1>
      <Suspense fallback={<p role="status">Checking Stripe for disputes…</p>}>
        <Cases />
      </Suspense>
    </main>
  );
}
