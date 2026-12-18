import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { WIDTH } from "@/components/band";
import { CaseHeader, CaseLoading } from "@/components/case-header";
import { EvidenceSummary } from "@/components/evidence-summary";
import { Slip } from "@/components/slip";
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
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_20rem]">
      <section className="flex min-w-0 flex-col gap-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-2xl font-semibold tracking-tight">
            What Stripe will get
          </h2>
          <Link href={`/cases/${item.id}/edit`} className="text-sm underline">
            Edit draft
          </Link>
        </div>
        <Slip className="md:p-8">
          <EvidenceSummary evidence={evidence} />
        </Slip>
      </section>
      <SignOff
        caseId={item.id}
        token={confirmToken(item.id, evidence)}
        savedToStripe={item.savedAt !== null}
        stripeUrl={stripeDisputeUrl(item.disputeId)}
      />
    </div>
  );
}

async function CaseDetails({
  params,
}: Pick<PageProps<"/cases/[id]">, "params">) {
  const item = await findCase(params);
  if (!item) notFound();
  const open = needsResponse(item.status);
  if (open && item.rebuttal === null) redirect(`/cases/${item.id}/edit`);
  return (
    <>
      <CaseHeader item={item} />
      <div className={`${WIDTH} py-10`}>
        {open ? (
          <Review item={item} />
        ) : (
          <p role="status" className="max-w-2xl text-xl leading-relaxed">
            {item.filedAt
              ? "Your evidence is filed, and the email excerpts are deleted."
              : "This dispute is closed to new evidence."}{" "}
            Status: {humanize(item.status)}.
          </p>
        )}
      </div>
    </>
  );
}

export default function CasePage({ params }: PageProps<"/cases/[id]">) {
  return (
    <main>
      <Suspense fallback={<CaseLoading label="Opening the case…" />}>
        <CaseDetails params={params} />
      </Suspense>
    </main>
  );
}
