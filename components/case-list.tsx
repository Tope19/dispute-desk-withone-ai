import Link from "next/link";
import type { Case } from "@/lib/cases";
import {
  deadline,
  formatMoney,
  humanize,
  needsResponse,
} from "@/lib/case-display";

function Status({ item, now }: { item: Case; now: Date }) {
  if (!needsResponse(item.status) || !item.dueBy) {
    return <span>{humanize(item.status)}</span>;
  }
  const { label, urgent } = deadline(item.dueBy, now);
  return (
    <time
      dateTime={item.dueBy.toISOString()}
      className={urgent ? "font-medium text-red-700 dark:text-red-400" : ""}
    >
      {label}
    </time>
  );
}

export function CaseList({ cases, now }: { cases: Case[]; now: Date }) {
  if (cases.length === 0) {
    return <p>No disputes. When one opens in Stripe, it will appear here.</p>;
  }
  return (
    <ul className="divide-y divide-foreground/10 border-y border-foreground/10">
      {cases.map((item) => (
        <li key={item.id}>
          <Link
            href={`/cases/${item.id}`}
            className="flex justify-between gap-4 py-4 hover:bg-foreground/5"
          >
          <div className="min-w-0">
            <p className="font-medium">{humanize(item.reason)}</p>
            <p className="truncate text-sm opacity-70">
              {item.customerName ?? item.customerEmail ?? "Unknown customer"}
              {needsResponse(item.status) && item.suggestionCount
                ? ` · ${item.suggestionCount} ${item.suggestionCount === 1 ? "email" : "emails"} may help`
                : ""}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-medium tabular-nums">
              {formatMoney(item.amount, item.currency)}
            </p>
            <p className="text-sm tabular-nums">
              <Status item={item} now={now} />
            </p>
          </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
