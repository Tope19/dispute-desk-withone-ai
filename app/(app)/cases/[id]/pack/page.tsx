import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { WIDTH } from "@/components/band";
import { CaseHeader, CaseLoading } from "@/components/case-header";
import { EvidenceSummary } from "@/components/evidence-summary";
import { Slip } from "@/components/slip";
import { PrintButton } from "@/components/print-button";
import { findCase } from "@/lib/cases";
import { evidenceFor } from "@/lib/sign-off";

/** Reads only our own database, so it works without any grant. */
async function Pack({ params }: Pick<PageProps<"/cases/[id]/pack">, "params">) {
  const item = await findCase(params);
  if (!item || item.rebuttal === null) notFound();
  return (
    <>
      <CaseHeader item={item} />
      <div className={`${WIDTH} flex flex-col gap-6 py-10`}>
        <nav className="flex items-center justify-between gap-4 print:hidden">
          <Link href={`/cases/${item.id}`} className="text-sm underline">
            Back to the case
          </Link>
          <PrintButton />
        </nav>
        <p>Stripe dispute: {item.disputeId}</p>
        {item.filedAt && (
          <p>The email excerpts were deleted when this was filed.</p>
        )}
        <Slip className="md:p-8 print:p-0 print:shadow-none">
          <EvidenceSummary evidence={await evidenceFor(item)} />
        </Slip>
      </div>
    </>
  );
}

export default function PackPage({ params }: PageProps<"/cases/[id]/pack">) {
  return (
    <main>
      <Suspense fallback={<CaseLoading label="Preparing the evidence pack…" />}>
        <Pack params={params} />
      </Suspense>
    </main>
  );
}
