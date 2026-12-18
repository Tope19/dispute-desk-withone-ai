import {
  deadline,
  formatMoney,
  humanize,
  needsResponse,
} from "@/lib/case-display";
import type { Case } from "@/lib/cases";

export function CaseHeader({ item }: { item: Case }) {
  return (
    <header>
      <h1 className="text-2xl font-semibold tracking-tight">
        {humanize(item.reason)}, {formatMoney(item.amount, item.currency)}
      </h1>
      <p>
        {item.customerName ?? item.customerEmail ?? "Unknown customer"}
        {item.description && ` · ${item.description}`}
      </p>
      {needsResponse(item.status) && item.dueBy && (
        <p className="font-medium">
          {deadline(item.dueBy, new Date()).label} to respond
        </p>
      )}
    </header>
  );
}
