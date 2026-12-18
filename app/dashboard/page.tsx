import { Suspense } from "react";
import { CaseList } from "@/components/case-list";
import { LiveCases } from "@/components/live-cases";
import { Reconnect } from "@/components/reconnect";
import { TrustPanel } from "@/components/trust-panel";
import { recentActivity } from "@/lib/activity";
import { recovered } from "@/lib/case-display";
import { casesVersion, listCases, syncCases } from "@/lib/cases";
import { describeGrant } from "@/lib/grant";
import { isConnected, listConnections } from "@/lib/one";
import { problemOf } from "@/lib/one-errors";
import { currentUserId } from "@/lib/session";

const NOTICES = {
  blocked:
    "Your One grant doesn't let Dispute Desk read disputes, so this list may be out of date.",
  failed: "We couldn't reach Stripe, so this list may be out of date.",
};

async function Trust({ userId }: { userId: string }) {
  const connections = await listConnections(userId).catch(() => null);
  if (!connections) return <p role="status">We couldn&apos;t read your access from One.</p>;
  return (
    <TrustPanel
      grants={describeGrant(connections)}
      activity={await recentActivity(userId)}
    />
  );
}

async function Cases() {
  const userId = await currentUserId();
  if (!userId || !(await isConnected(userId))) {
    return <Reconnect wasConnected={false} returnTo="/dashboard" />;
  }
  const problem = await syncCases(userId).then(() => null, problemOf);
  if (problem === "revoked") {
    return <Reconnect wasConnected returnTo="/dashboard" />;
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
      <LiveCases version={await casesVersion(userId)} />
      <CaseList cases={cases} now={new Date()} />
      <Suspense fallback={<p role="status">Reading your access from One…</p>}>
        <Trust userId={userId} />
      </Suspense>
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
