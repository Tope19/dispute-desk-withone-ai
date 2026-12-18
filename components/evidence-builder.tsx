"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { EmailChoices } from "@/components/email-choices";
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

const MESSAGES = {
  idle: "Saving keeps your draft here. Nothing goes to Stripe.",
  saving: "Saving…",
  error:
    "We couldn't save your draft. Your changes are still here, so try again.",
};

export function EvidenceBuilder(props: Props) {
  const router = useRouter();
  const { caseId, suggestions, savedRebuttal, details } = props;
  const chosenFrom = (ids: Set<string>) =>
    suggestions.filter(({ id }) => ids.has(id));
  const draftFor = (ids: Set<string>) =>
    draftRebuttal({
      ...details,
      fields: chosenFrom(ids).map(({ field }) => field),
    });
  const [ticked, setTicked] = useState(() => new Set(props.savedIds));
  // A saved draft only counts as the user's own if they changed the template.
  const [edited, setEdited] = useState(() =>
    savedRebuttal === draftFor(new Set(props.savedIds)) ? null : savedRebuttal,
  );
  const [status, setStatus] = useState<keyof typeof MESSAGES>("idle");

  // The draft follows the ticks until the user writes their own.
  const draft = draftFor(ticked);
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
      body: JSON.stringify({
        messageIds: chosenFrom(ticked).map(({ id }) => id),
        rebuttal,
      }),
    }).catch(() => null);
    if (!response?.ok) return setStatus("error");
    // The review reads the saved draft, so it doesn't search Gmail again.
    router.push(`/cases/${caseId}`);
    router.refresh();
  }

  return (
    <div className="grid items-start gap-10 lg:grid-cols-2">
      <EmailChoices emails={suggestions} ticked={ticked} onToggle={toggle} />

      <div className="flex flex-col gap-5 lg:sticky lg:top-6">
        <div className="flex flex-col gap-2">
          <label htmlFor="rebuttal" className="text-lg font-semibold">
            Your response
          </label>
          <textarea
            id="rebuttal"
            rows={12}
            maxLength={5000}
            className="rounded-lg border border-input bg-card p-4 leading-relaxed"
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
          <Button
            size="lg"
            onClick={save}
            disabled={status === "saving" || !rebuttal.trim()}
          >
            Save and review
          </Button>
          {savedRebuttal !== null && (
            <Link href={`/cases/${caseId}`} className="text-sm underline">
              Cancel
            </Link>
          )}
          <p role="status" className="text-sm text-muted-foreground">
            {MESSAGES[status]}
          </p>
        </div>
      </div>
    </div>
  );
}
