"use client";

import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
import { Button } from "@/components/ui/button";

const POLL_MS = 3000;

/** Shows new cases as they arrive, and syncs with Stripe on request. */
export function LiveCases({ version }: { version: string }) {
  const router = useRouter();
  const [syncing, startSync] = useTransition();

  useEffect(() => {
    // One refresh at a time. This runs again when it ends.
    if (syncing) return;
    let stopped = false;
    async function check() {
      if (document.hidden) return;
      const response = await fetch("/api/cases/version", {
        cache: "no-store",
      }).catch(() => null);
      const latest = response?.ok
        ? await response.json().catch(() => null)
        : null;
      if (stopped || !latest || latest.version === version) return;
      startSync(() => router.refresh());
    }
    const timer = setInterval(check, POLL_MS);
    // Browsers slow timers in hidden tabs, so don't wait for the next one.
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [router, version, syncing]);

  return (
    <Button
      type="button"
      variant="outline"
      disabled={syncing}
      onClick={() => startSync(() => router.refresh())}
      className="border-brand-muted bg-transparent text-brand-foreground hover:bg-brand-line hover:text-brand-foreground dark:border-brand-muted dark:bg-transparent"
    >
      {syncing ? "Checking…" : "Check for updates"}
    </Button>
  );
}
