import Link from "next/link";
import { Band } from "@/components/band";
import {
  deadline,
  formatMoney,
  humanize,
  needsResponse,
} from "@/lib/case-display";
import type { Case } from "@/lib/cases";

export function CaseHeader({ item }: { item: Case }) {
  return (
    <Band>
      <Link
        href="/dashboard"
        className="text-sm text-brand-muted underline print:hidden"
      >
        All disputes
      </Link>
      <header className="mt-6 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <h1 className="text-3xl leading-tight font-semibold tracking-tight md:text-5xl">
            {humanize(item.reason)}, {formatMoney(item.amount, item.currency)}
          </h1>
          <p className="mt-2 text-lg text-brand-muted print:text-black">
            {item.customerName ?? item.customerEmail ?? "Unknown customer"}
            {item.description && `, ${item.description}`}
          </p>
        </div>
        {needsResponse(item.status) && item.dueBy && (
          <p className="shrink-0 text-lg">
            <span className="marker font-semibold">
              {deadline(item.dueBy, new Date()).label}
            </span>{" "}
            to answer
          </p>
        )}
      </header>
    </Band>
  );
}

export function CaseLoading({ label }: { label: string }) {
  return (
    <Band>
      <p role="status" className="mt-11 text-3xl font-semibold tracking-tight">
        {label}
      </p>
    </Band>
  );
}
