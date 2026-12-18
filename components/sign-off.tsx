"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConnectApps } from "./connect-apps";

type Props = {
  caseId: string;
  token: string;
  savedToStripe: boolean;
  stripeUrl: string;
};

const ERRORS: Record<string, string> = {
  changed:
    "This draft changed in another tab. Reload to review the new version.",
  closed: "This dispute no longer accepts evidence. Reload to see its status.",
  revoked: "Dispute Desk can't reach your Stripe. Reconnect, then try again.",
};
const UNKNOWN =
  "We couldn't confirm that with Stripe. Check the dispute in Stripe before you try again.";

export function SignOff({ caseId, token, savedToStripe, stripeUrl }: Props) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState<"save" | "file" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function send(action: "save" | "file") {
    setBusy(action);
    setError(null);
    const response = await fetch(`/api/cases/${caseId}/${action}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token }),
    }).catch(() => null);
    const body = await response?.json().catch(() => null);
    dialog.current?.close();
    setBusy(null);
    if (response?.ok) router.refresh();
    else setError(body?.error ?? "failed");
  }

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
      <h2 className="text-lg font-semibold">Ready to send it?</h2>
      {error === "blocked" ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-lg bg-marker p-4 text-ink"
        >
          <p>
            Your One grant lets Dispute Desk read Stripe, not write. Your draft
            is safe. Download the evidence pack and file it yourself, or allow
            &ldquo;Update a Dispute&rdquo; in One.
          </p>
          <ConnectApps
            connected={false}
            label="Change access in One"
            openApp="stripe"
            returnTo={`/cases/${caseId}`}
          />
        </div>
      ) : (
        error && (
          <p role="alert" className="text-destructive">
            {ERRORS[error] ?? UNKNOWN}
          </p>
        )
      )}

      <div className="flex flex-col gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={busy !== null}
          onClick={() => send("save")}
        >
          {busy === "save" ? "Saving to Stripe…" : "Save to Stripe"}
        </Button>
        <Button
          type="button"
          disabled={busy !== null}
          onClick={() => dialog.current?.showModal()}
        >
          File with Stripe
        </Button>
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        {savedToStripe
          ? "Saved to Stripe, not filed. You can still change it."
          : "Saving to Stripe stores this on the dispute. You can still change it until you file."}
      </p>
      <div className="flex flex-col items-start gap-2 border-t pt-4 text-sm">
        <a className="underline" href={`/cases/${caseId}/pack`}>
          Download evidence pack
        </a>
        <a
          className="underline"
          href={stripeUrl}
          target="_blank"
          rel="noreferrer"
        >
          Open in Stripe
        </a>
      </div>

      <dialog
        ref={dialog}
        aria-labelledby="file-title"
        className="m-auto max-w-md rounded-2xl bg-card p-6 text-card-foreground backdrop:bg-black/50"
      >
        <h2 id="file-title" className="text-lg font-semibold">
          File this evidence?
        </h2>
        <p className="mt-2">
          This is final. Stripe sends it to the card issuer and you can&apos;t
          edit it after. We then delete the email excerpts, so download the
          evidence pack first if you want a copy.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button
            type="button"
            autoFocus
            variant="outline"
            disabled={busy !== null}
            onClick={() => dialog.current?.close()}
          >
            Go back
          </Button>
          <Button
            type="button"
            disabled={busy !== null}
            onClick={() => send("file")}
          >
            {busy === "file" ? "Filing…" : "File with Stripe"}
          </Button>
        </div>
      </dialog>
    </section>
  );
}
