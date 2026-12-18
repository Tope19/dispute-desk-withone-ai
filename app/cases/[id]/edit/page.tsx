import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { CaseHeader } from "@/components/case-header";
import { ConnectApps } from "@/components/connect-apps";
import { EvidenceBuilder } from "@/components/evidence-builder";
import { formatMoney, needsResponse } from "@/lib/case-display";
import { findCase, type Case } from "@/lib/cases";
import { listEvidence, suggestEvidence } from "@/lib/evidence-store";
import { problemOf } from "@/lib/one-errors";

const NOTICES = {
  blocked:
    "Your One grant doesn't let Dispute Desk search Gmail, so there are no suggestions. You can still write a response.",
  failed:
    "We couldn't reach Gmail, so there are no suggestions. Reload to try again.",
};

async function Evidence({ item }: { item: Case }) {
  const [result, saved] = await Promise.all([
    suggestEvidence(item).then(
      (suggestions) => ({ suggestions, problem: null }),
      (error: unknown) => ({ suggestions: [], problem: problemOf(error) }),
    ),
    listEvidence(item.id),
  ]);
  if (result.problem === "revoked") {
    return (
      <section className="flex flex-col items-start gap-4">
        <p>Dispute Desk can&apos;t reach your Gmail. Reconnect to continue.</p>
        <ConnectApps connected={false} returnTo={`/cases/${item.id}/edit`} />
      </section>
    );
  }
  // Without the emails on screen, saving would drop the earlier selection.
  if (result.problem && saved.length > 0) {
    return <p role="status">{NOTICES[result.problem]} Your draft is safe.</p>;
  }
  return (
    <>
      {result.problem && <p role="status">{NOTICES[result.problem]}</p>}
      {!item.customerEmail && (
        <p role="status">
          Stripe has no email for this customer, so we can&apos;t search Gmail.
        </p>
      )}
      <EvidenceBuilder
        caseId={item.id}
        suggestions={result.suggestions}
        savedIds={saved.map(({ gmailMessageId }) => gmailMessageId)}
        savedRebuttal={item.rebuttal}
        details={{
          reason: item.reason,
          amount: formatMoney(item.amount, item.currency),
          customerName: item.customerName,
          chargedOn:
            item.chargedAt?.toLocaleDateString("en-US", {
              dateStyle: "long",
              timeZone: "UTC",
            }) ?? null,
          description: item.description,
        }}
      />
    </>
  );
}

async function EditCase({ params }: Pick<PageProps<"/cases/[id]/edit">, "params">) {
  const item = await findCase(params);
  if (!item) notFound();
  if (!needsResponse(item.status)) redirect(`/cases/${item.id}`);
  return (
    <>
      <CaseHeader item={item} />
      <Suspense fallback={<p role="status">Searching Gmail for this customer…</p>}>
        <Evidence item={item} />
      </Suspense>
    </>
  );
}

export default function EditPage({ params }: PageProps<"/cases/[id]/edit">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 p-6">
      <Suspense fallback={<p role="status">Opening the case…</p>}>
        <EditCase params={params} />
      </Suspense>
    </main>
  );
}
