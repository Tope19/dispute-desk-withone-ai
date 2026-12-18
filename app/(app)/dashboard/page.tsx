import { Suspense } from "react";
import { Band, WIDTH } from "@/components/band";
import { CaseList } from "@/components/case-list";
import { LiveCases } from "@/components/live-cases";
import { MoneySummary } from "@/components/money-summary";
import { Reconnect } from "@/components/reconnect";
import { TrustPanel } from "@/components/trust-panel";
import { Skeleton } from "@/components/ui/skeleton";
import { groupActivity, recentActivity } from "@/lib/activity";
import { casesVersion, listCases, syncCases } from "@/lib/cases";
import { describeGrant } from "@/lib/grant";
import { isConnected, listConnections } from "@/lib/one";
import { problemOf } from "@/lib/one-errors";
import { currentUserId } from "@/lib/session";

const ACTIVITY_LINES = 7;
const NOTICES = {
  blocked:
    "You haven't let this app see your cases in Stripe, so this list may be old.",
  failed:
    "We couldn't reach Stripe, so this list may be old. Try again in a minute.",
};

async function Trust({ userId }: { userId: string }) {
  const connections = await listConnections(userId).catch(() => null);
  if (!connections) {
    return <p role="status">We couldn&apos;t read your access from One.</p>;
  }
  const activity = groupActivity(await recentActivity(userId));
  return (
    <TrustPanel
      grants={describeGrant(connections)}
      activity={activity.slice(0, ACTIVITY_LINES)}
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
  return (
    <>
      <Band>
        <MoneySummary
          cases={cases}
          action={<LiveCases version={await casesVersion(userId)} />}
        />
      </Band>
      <div
        className={`${WIDTH} grid items-start gap-10 py-10 lg:grid-cols-[1fr_20rem]`}
      >
        <div className="flex min-w-0 flex-col gap-6">
          {problem && (
            <p
              role="status"
              className="rounded-lg bg-marker px-4 py-3 text-ink"
            >
              {NOTICES[problem]}
            </p>
          )}
          <CaseList cases={cases} now={new Date()} />
        </div>
        <aside
          id="access"
          aria-label="Access and activity"
          className="flex flex-col gap-4"
        >
          <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
            <Trust userId={userId} />
          </Suspense>
        </aside>
      </div>
    </>
  );
}

function Loading() {
  return (
    <>
      <Band>
        <p
          role="status"
          className="text-3xl font-semibold tracking-tight md:text-5xl"
        >
          Checking for updates…
        </p>
        <Skeleton className="mt-10 h-24 bg-brand-line" />
      </Band>
      <div className={`${WIDTH} grid gap-10 py-10 lg:grid-cols-[1fr_20rem]`}>
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    </>
  );
}

export default function Dashboard() {
  return (
    <main>
      <Suspense fallback={<Loading />}>
        <Cases />
      </Suspense>
    </main>
  );
}
