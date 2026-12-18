"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FenceResult } from "@/lib/fence";

type State = "idle" | "testing" | "failed" | FenceResult;

export function FenceTest() {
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
    <section className="flex flex-col items-start gap-3">
      <h3 className="font-semibold">Test the fence</h3>
      <p className="text-sm">
        Dispute Desk never asked to send email. Make it try, and see what One
        says.
      </p>
      <button
        type="button"
        onClick={run}
        disabled={state === "testing"}
        className="rounded-lg border border-foreground/40 px-4 py-2 font-medium disabled:opacity-60"
      >
        {state === "testing" ? "Trying to send…" : "Try to send an email"}
      </button>
      <div role="status" className="w-full text-sm">
        {state === "failed" && (
          <p>The test didn&apos;t finish, so it proves nothing. Try again.</p>
        )}
        {typeof state === "object" && !state.blocked && (
          <p>One did not block this. Check the access you gave Gmail.</p>
        )}
        {typeof state === "object" && state.blocked && (
          <>
            <p>One blocked it. Nothing reached Gmail.</p>
            <pre className="mt-2 overflow-x-auto rounded-lg bg-foreground/5 p-3 font-mono">
              {`HTTP ${state.status}\nblockedByGrant: true\nrequest: ${state.requestId}`}
            </pre>
          </>
        )}
      </div>
    </section>
  );
}
