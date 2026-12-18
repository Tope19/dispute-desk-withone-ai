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
  changed: "You changed this in another tab. Reload to see the new one.",
  closed: "You can no longer reply to this case. Reload to see why.",
  revoked: "We can't reach your Stripe. Connect again, then retry.",
};
const UNKNOWN =
  "We're not sure that worked. Check the case in Stripe before you try again.";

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
            You haven&apos;t let this app send replies. Your reply is safe.
            Download it and send it yourself in Stripe, or turn on &ldquo;Update
            a Dispute&rdquo; in One.
          </p>
          <ConnectApps
            connected={false}
            label="Change what you allow"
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
          {busy === "save" ? "Saving…" : "Save without sending"}
        </Button>
        <Button
          type="button"
          disabled={busy !== null}
          onClick={() => dialog.current?.showModal()}
        >
          Send to the bank
        </Button>
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        {savedToStripe
          ? "Saved in Stripe, but not sent. You can still change it."
          : "Saving keeps it on the case in Stripe. You can still change it until you send it."}
      </p>
      <div className="flex flex-col items-start gap-2 border-t pt-4 text-sm">
        <a className="underline" href={`/cases/${caseId}/pack`}>
          Download a copy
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
          Send this to the bank?
        </h2>
        <p className="mt-2">
          You can only send it once, and you can&apos;t change it after. We will
          also delete the email text we saved, so download a copy first if you
          want one.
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
            {busy === "file" ? "Sending…" : "Yes, send it"}
          </Button>
        </div>
      </dialog>
    </section>
  );
}
