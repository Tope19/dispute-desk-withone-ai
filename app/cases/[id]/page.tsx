import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ConnectApps } from "@/components/connect-apps";
import { EvidenceBuilder } from "@/components/evidence-builder";
import {
  deadline,
  formatMoney,
  humanize,
  needsResponse,
} from "@/lib/case-display";
import { getCase, type Case } from "@/lib/cases";
import { listEvidence, suggestEvidence } from "@/lib/evidence-store";
import { problemOf } from "@/lib/one-errors";
import { currentUserId } from "@/lib/session";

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
        <ConnectApps connected={false} />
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

async function CaseDetails({ params }: Pick<PageProps<"/cases/[id]">, "params">) {
  const userId = await currentUserId();
  const id = z.uuid().safeParse((await params).id);
  const item = userId && id.success ? await getCase(userId, id.data) : null;
  if (!item) notFound();

  const open = needsResponse(item.status);
  return (
    <>
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">
          {humanize(item.reason)}, {formatMoney(item.amount, item.currency)}
        </h1>
        <p>
          {item.customerName ?? item.customerEmail ?? "Unknown customer"}
          {item.description && ` · ${item.description}`}
        </p>
        {open && item.dueBy && (
          <p className="font-medium">
            {deadline(item.dueBy, new Date()).label} to respond
          </p>
        )}
      </header>
      {open ? (
        <Suspense fallback={<p role="status">Searching Gmail for this customer…</p>}>
          <Evidence item={item} />
        </Suspense>
      ) : (
        <p>
          This dispute is closed to new evidence. Status: {humanize(item.status)}.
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
