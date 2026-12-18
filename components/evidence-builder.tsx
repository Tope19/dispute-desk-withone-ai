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
  idle: "Nothing is sent yet. You can check it first.",
  saving: "Saving…",
  saved: "Saved.",
  error:
    "We couldn't save it. Your words are still here, so please try again.",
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
    // Next keeps this page's state, so "saving" would still show on return.
    setStatus("saved");
    // Don't refresh as well: it can cancel the move to the review.
    router.push(`/cases/${caseId}`);
  }

  return (
    <div className="grid items-start gap-10 lg:grid-cols-2">
      <EmailChoices emails={suggestions} ticked={ticked} onToggle={toggle} />

      <div className="flex flex-col gap-5 lg:sticky lg:top-6">
        <div className="flex flex-col gap-2">
          <label htmlFor="rebuttal" className="text-lg font-semibold">
            Your reply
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
              Use our suggested reply
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <Button
            size="lg"
            onClick={save}
            disabled={status === "saving" || !rebuttal.trim()}
          >
            Save and check
          </Button>
          {savedRebuttal !== null && (
            <Link href={`/cases/${caseId}`} className="text-sm underline">
              Cancel
            </Link>
          )}
          <p role="status" className="text-sm text-muted-foreground">
            {MESSAGES[status]}
            {status === "saved" && (
              <>
                {" "}
                <Link href={`/cases/${caseId}`} className="underline">
                  Check your reply
                </Link>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
