import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  deadline,
  formatDay,
  formatMoney,
  humanize,
  stageOf,
  type Stage,
} from "@/lib/case-display";
import type { Case } from "@/lib/cases";

type Props = { cases: Case[]; now: Date };

const customerOf = (item: Case) =>
  item.customerName ?? item.customerEmail ?? "Unknown customer";

function nextStep({ rebuttal, savedAt, suggestionCount }: Case) {
  if (savedAt) return "Saved to Stripe, but not filed yet.";
  if (rebuttal !== null) return "Your draft is ready to review.";
  if (!suggestionCount)
    return "Look for proof in your inbox, or write your side.";
  return suggestionCount === 1
    ? "1 email may help your case."
    : `${suggestionCount} emails may help your case.`;
}

/** The dispute with the nearest deadline. */
function NextCase({ item, now }: { item: Case; now: Date }) {
  return (
    <article className="grid gap-6 rounded-2xl border bg-card p-6 md:grid-cols-[1fr_auto] md:p-8">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="text-2xl font-semibold tracking-tight">
          {humanize(item.reason)}
        </h2>
        <p className="text-muted-foreground">{customerOf(item)}</p>
        {item.description && (
          <p className="text-muted-foreground">{item.description}</p>
        )}
      </div>
      <p className="text-4xl font-semibold tracking-tight md:text-right">
        {formatMoney(item.amount, item.currency)}
      </p>
      <div className="flex flex-col justify-end gap-2">
        {item.dueBy && (
          <p>
            <span className="marker font-semibold">
              {deadline(item.dueBy, now).label}
            </span>{" "}
            <span className="text-muted-foreground">
              to answer, by {formatDay(item.dueBy)}
            </span>
          </p>
        )}
        <p>{nextStep(item)}</p>
      </div>
      <Button asChild size="lg" className="self-end">
        <Link href={`/cases/${item.id}`}>
          {item.rebuttal === null ? "Build your answer" : "Review your draft"}
        </Link>
      </Button>
    </article>
  );
}

function Status({ item, now }: { item: Case; now: Date }) {
  const stage = stageOf(item.status);
  if (stage !== "answer") {
    return (
      <Badge variant={stage === "won" ? "default" : "secondary"}>
        {humanize(item.status)}
      </Badge>
    );
  }
  if (!item.dueBy) return null;
  const { label, urgent } = deadline(item.dueBy, now);
  return (
    <time
      dateTime={item.dueBy.toISOString()}
      className={`text-sm ${urgent ? "font-semibold text-destructive" : ""}`}
    >
      {label}
    </time>
  );
}

function Rows({ title, cases, now }: Props & { title: string }) {
  if (cases.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
        {cases.map((item) => (
          <li key={item.id}>
            <Link
              href={`/cases/${item.id}`}
              className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-4 transition-colors hover:bg-accent sm:grid-cols-[1fr_8rem_6rem_auto]"
            >
              <span className="min-w-0">
                <span className="block font-medium">
                  {humanize(item.reason)}
                </span>
                <span className="block truncate text-sm text-muted-foreground">
                  {customerOf(item)}
                </span>
              </span>
              <span className="row-start-2 sm:row-auto">
                <Status item={item} now={now} />
              </span>
              <span className="text-right font-semibold">
                {formatMoney(item.amount, item.currency)}
              </span>
              <CaretRightIcon
                aria-hidden
                className="hidden text-muted-foreground sm:block"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CaseList({ cases, now }: Props) {
  const inStages = (...stages: Stage[]) =>
    cases.filter(({ status }) => stages.includes(stageOf(status)));
  const [next, ...waiting] = inStages("answer");
  return (
    <div className="flex min-w-0 flex-col gap-10">
      {next ? (
        <NextCase item={next} now={now} />
      ) : (
        <div className="rounded-2xl border bg-card p-6 md:p-8">
          <h2 className="text-2xl font-semibold tracking-tight">
            You&apos;re all caught up
          </h2>
          <p className="mt-1 text-muted-foreground">
            When a dispute opens in Stripe, it appears here with its deadline.
          </p>
        </div>
      )}
      <Rows title="Also waiting for you" cases={waiting} now={now} />
      <Rows title="With the bank" cases={inStages("bank")} now={now} />
      <Rows
        title="Closed"
        cases={inStages("won", "lost", "closed")}
        now={now}
      />
    </div>
  );
}
