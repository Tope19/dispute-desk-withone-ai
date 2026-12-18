import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CaseHeader } from "@/components/case-header";
import { EvidenceSummary } from "@/components/evidence-summary";
import { PrintButton } from "@/components/print-button";
import { findCase } from "@/lib/cases";
import { evidenceFor } from "@/lib/sign-off";

/** Reads only our own database, so it works without any grant. */
async function Pack({ params }: Pick<PageProps<"/cases/[id]/pack">, "params">) {
  const item = await findCase(params);
  if (!item || item.rebuttal === null) notFound();
  return (
    <>
      <nav className="flex items-center justify-between gap-4 print:hidden">
        <Link href={`/cases/${item.id}`} className="text-sm underline">
          Back to the case
        </Link>
        <PrintButton />
      </nav>
      <CaseHeader item={item} />
      <p>Stripe dispute: {item.disputeId}</p>
      {item.filedAt && (
        <p>The email excerpts were deleted when this was filed.</p>
      )}
      <EvidenceSummary evidence={await evidenceFor(item)} />
    </>
  );
}

export default function PackPage({ params }: PageProps<"/cases/[id]/pack">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 p-6">
      <Suspense fallback={<p role="status">Preparing the evidence pack…</p>}>
        <Pack params={params} />
      </Suspense>
    </main>
  );
}
