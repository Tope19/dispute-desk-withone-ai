"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { FenceResult } from "@/lib/fence";

type State = "idle" | "testing" | "failed" | FenceResult;

export function FenceTest({ className }: { className: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>("idle");

  async function run() {
    setState("testing");
    const response = await fetch("/api/fence", { method: "POST" }).catch(
      () => null,
    );
    setState(response?.ok ? await response.json() : "failed");
    router.refresh();
  }

  return (
    <section className={className}>
      <h2 className="text-lg font-semibold">Try to break the rules</h2>
      <p className="text-sm text-muted-foreground">
        This app is not allowed to send emails. Make it try, and watch One stop
        it.
      </p>
      <Button
        type="button"
        variant="secondary"
        onClick={run}
        disabled={state === "testing"}
      >
        {state === "testing" ? "Trying to send…" : "Try to send an email"}
      </Button>
      <div role="status" className="text-sm empty:hidden">
        {state === "failed" && (
          <p>The test didn&apos;t finish. Please try again.</p>
        )}
        {typeof state === "object" && !state.blocked && (
          <p>One did not stop this. Check what you allow for Gmail.</p>
        )}
        {typeof state === "object" && state.blocked && (
          <>
            <p>One stopped it. No email was sent.</p>
            <pre className="mt-2 overflow-x-auto rounded-lg bg-brand p-3 font-mono text-xs leading-relaxed text-brand-foreground">
              {`HTTP ${state.status}\nblockedByGrant: true\nrequest: ${state.requestId}`}
            </pre>
          </>
        )}
      </div>
    </section>
  );
}
