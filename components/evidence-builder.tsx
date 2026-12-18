"use client";

import { useState } from "react";
import { EVIDENCE_FIELDS } from "@/lib/evidence";
import type { Suggestion } from "@/lib/evidence-store";
import { draftRebuttal, type RebuttalInput } from "@/lib/rebuttal";

type Props = {
  caseId: string;
  suggestions: Suggestion[];
  /** Emails the user ticked and saved before. Empty on a new case. */
  savedIds: string[];
  savedRebuttal: string | null;
  details: Omit<RebuttalInput, "fields">;
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  });

const MESSAGES = {
  idle: "Saving keeps your draft here. Nothing goes to Stripe.",
  saving: "Saving…",
  saved: "Draft saved. Nothing has gone to Stripe.",
  error: "We couldn't save your draft. Your changes are still here, so try again.",
};

export function EvidenceBuilder(props: Props) {
  const { caseId, suggestions, savedRebuttal, details } = props;
  const [ticked, setTicked] = useState(() => new Set(props.savedIds));
  const [edited, setEdited] = useState(savedRebuttal);
  const [status, setStatus] = useState<keyof typeof MESSAGES>("idle");

  const chosen = suggestions.filter(({ id }) => ticked.has(id));
  // The draft follows the ticks until the user writes their own.
  const draft = draftRebuttal({
    ...details,
    fields: chosen.map(({ field }) => field),
  });
  const rebuttal = edited ?? draft;

  function toggle(id: string) {
    const next = new Set(ticked);
    if (!next.delete(id)) next.add(id);
    setTicked(next);
    setStatus("idle");
  }

  async function save() {
    setStatus("saving");
    const response = await fetch(`/api/cases/${caseId}/evidence`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messageIds: chosen.map(({ id }) => id), rebuttal }),
    }).catch(() => null);
    setStatus(response?.ok ? "saved" : "error");
  }

  return (
    <div className="flex flex-col gap-8">
      <fieldset className="flex flex-col gap-3">
        <legend className="text-lg font-semibold">Emails</legend>
        <p className="text-sm">Only what you tick leaves your inbox.</p>
        {suggestions.length === 0 && (
          <p>No emails with this customer mention the order.</p>
        )}
        {suggestions.map((email) => (
          <label
            key={email.id}
            className="flex cursor-pointer gap-3 rounded-lg border border-foreground/15 p-4 has-checked:border-foreground"
          >
            <input
              type="checkbox"
              className="mt-1 size-4 shrink-0"
              checked={ticked.has(email.id)}
              onChange={() => toggle(email.id)}
            />
            <span className="flex min-w-0 flex-col gap-1">
              <span className="text-sm opacity-70">
                {EVIDENCE_FIELDS[email.field]} · {formatDate(email.date)}
              </span>
              <span className="font-medium">{email.subject || "No subject"}</span>
              <span className="truncate text-sm">{email.from}</span>
              <span className="text-sm wrap-anywhere opacity-80">
                {email.snippet}
              </span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor="rebuttal" className="text-lg font-semibold">
          Your response
        </label>
        <textarea
          id="rebuttal"
          rows={9}
          maxLength={5000}
          className="rounded-lg border border-foreground/30 p-3"
          value={rebuttal}
          onChange={(event) => {
            setEdited(event.target.value);
            setStatus("idle");
          }}
        />
        {edited !== null && edited !== draft && (
          <button
            type="button"
            className="self-start text-sm underline"
            onClick={() => {
              setEdited(null);
              setStatus("idle");
            }}
          >
            Use the suggested draft
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={save}
          disabled={status === "saving"}
          className="rounded-lg bg-foreground px-4 py-2 font-medium text-background disabled:opacity-60"
        >
          Save draft
        </button>
        <p role="status" className="text-sm">
          {MESSAGES[status]}
        </p>
      </div>
    </div>
  );
}
