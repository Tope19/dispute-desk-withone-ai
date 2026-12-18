import {
  EVIDENCE_FIELDS,
  type Email,
  type EvidenceField,
} from "@/lib/evidence";

type Props = {
  emails: (Email & { field: EvidenceField })[];
  ticked: Set<string>;
  onToggle: (id: string) => void;
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  });

/** The emails that may help. Nothing is ticked for the user. */
export function EmailChoices({ emails, ticked, onToggle }: Props) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="text-lg font-semibold">Emails that may help</legend>
      <p className="text-sm text-muted-foreground">
        Only the ones you tick will be used.
      </p>
      {emails.length === 0 && (
        <p>
          We found no emails with this customer about the order. You can still write your reply.
        </p>
      )}
      {emails.map((email) => (
        <label
          key={email.id}
          className="flex cursor-pointer gap-3 rounded-lg border bg-card p-4 transition-colors hover:border-input has-checked:border-primary has-checked:bg-secondary"
        >
          <input
            type="checkbox"
            className="mt-1 size-4 shrink-0 accent-primary"
            checked={ticked.has(email.id)}
            onChange={() => onToggle(email.id)}
          />
          <span className="flex min-w-0 flex-col gap-1">
            <span className="text-sm text-muted-foreground">
              {EVIDENCE_FIELDS[email.field]} · {formatDate(email.date)}
            </span>
            <span className="font-medium">{email.subject || "No subject"}</span>
            <span className="truncate text-sm">{email.from}</span>
            <span className="text-sm leading-relaxed wrap-anywhere">
              <span
                className={ticked.has(email.id) ? "marker marker-draw" : ""}
              >
                {email.snippet}
              </span>
            </span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
