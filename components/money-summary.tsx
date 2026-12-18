import { formatMoney, moneyByStage, type Stage } from "@/lib/case-display";
import type { Case } from "@/lib/cases";
import type { ReactNode } from "react";

const STAGES: Record<Stage, { label: string; color: string }> = {
  answer: { label: "Waiting for you", color: "bg-marker" },
  bank: { label: "With the bank", color: "bg-[#7fd1a8]" },
  won: { label: "Won back", color: "bg-paper" },
  lost: { label: "Lost", color: "bg-[#c4604f]" },
  closed: { label: "Closed", color: "bg-brand-line" },
};

type Props = { cases: Case[]; action: ReactNode };

/** The one thing to know, then where the rest of the money is. */
export function MoneySummary({ cases, action }: Props) {
  const money = moneyByStage(cases);
  const waiting = money.flatMap(({ currency, stages }) =>
    stages
      .filter(({ stage, amount }) => stage === "answer" && amount > 0)
      .map(({ amount }) => formatMoney(amount, currency)),
  );
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col items-start justify-between gap-5 md:flex-row">
        <h1 className="max-w-3xl text-3xl leading-[1.15] font-semibold tracking-tight text-balance md:text-5xl">
          {waiting.length > 0 ? (
            <>
              <span className="marker rounded-md leading-none">
                {waiting.join(" + ")}
              </span>{" "}
              is waiting for your answer
            </>
          ) : (
            "Nothing needs your answer"
          )}
        </h1>
        {action}
      </div>
      {money.map(({ currency, total, stages }) => (
        <div key={currency} className="flex flex-col gap-4">
          <div
            aria-hidden
            className="flex h-4 gap-1 overflow-hidden rounded-md"
          >
            {stages
              .filter(({ amount }) => amount > 0)
              .map(({ stage, amount }) => (
                <div
                  key={stage}
                  className={`min-w-2 ${STAGES[stage].color}`}
                  style={{ flexGrow: amount / total }}
                />
              ))}
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            {stages.map(({ stage, amount, count }) => (
              <div key={stage}>
                <dt className="flex items-center gap-2 text-sm text-brand-muted">
                  <span
                    aria-hidden
                    className={`size-2.5 rounded-xs ${STAGES[stage].color}`}
                  />
                  {STAGES[stage].label}
                </dt>
                <dd className="mt-1 text-xl font-semibold">
                  {formatMoney(amount, currency)}
                  <span className="ml-2 text-sm font-normal text-brand-muted">
                    {count} {count === 1 ? "case" : "cases"}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}
