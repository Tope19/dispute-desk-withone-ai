import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { CaseHeader } from "@/components/case-header";
import { EvidenceSummary } from "@/components/evidence-summary";
import { SignOff } from "@/components/sign-off";
import { humanize, needsResponse } from "@/lib/case-display";
import { findCase, type Case } from "@/lib/cases";
import { confirmToken } from "@/lib/confirm-token";
import { evidenceFor } from "@/lib/sign-off";
import { stripeDisputeUrl } from "@/lib/stripe";

/** The saved draft, exactly as Stripe would get it. Never searches Gmail. */
async function Review({ item }: { item: Case }) {
  const evidence = await evidenceFor(item);
  return (
    <>
      <section className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-semibold">What Stripe will get</h2>
          <Link href={`/cases/${item.id}/edit`} className="text-sm underline">
            Edit draft
          </Link>
        </div>
        <EvidenceSummary evidence={evidence} />
      </section>
      <SignOff
        caseId={item.id}
        token={confirmToken(item.id, evidence)}
        savedToStripe={item.savedAt !== null}
        stripeUrl={stripeDisputeUrl(item.disputeId)}
      />
    </>
  );
}

async function CaseDetails({ params }: Pick<PageProps<"/cases/[id]">, "params">) {
  const item = await findCase(params);
  if (!item) notFound();
  const open = needsResponse(item.status);
  if (open && item.rebuttal === null) redirect(`/cases/${item.id}/edit`);
  return (
    <>
      <CaseHeader item={item} />
      {open ? (
        <Review item={item} />
      ) : (
        <p role="status">
          {item.filedAt
            ? "Your evidence is filed, and the email excerpts are deleted."
            : "This dispute is closed to new evidence."}{" "}
          Status: {humanize(item.status)}.
        </p>
      )}
    </>
  );
}

export default function CasePage({ params }: PageProps<"/cases/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 p-6">
      <Link href="/dashboard" className="self-start text-sm underline">
        All disputes
      </Link>
      <Suspense fallback={<p role="status">Opening the case…</p>}>
        <CaseDetails params={params} />
      </Suspense>
    </main>
  );
}
