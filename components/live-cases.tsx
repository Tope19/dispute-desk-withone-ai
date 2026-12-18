"use client";

import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
import { Button } from "@/components/ui/button";

const POLL_MS = 5000;

/** Shows new cases as they arrive, and syncs with Stripe on request. */
export function LiveCases({ version }: { version: string }) {
  const router = useRouter();
  const [syncing, startSync] = useTransition();

  useEffect(() => {
    const timer = setInterval(async () => {
      if (document.hidden) return;
      const response = await fetch("/api/cases/version").catch(() => null);
      if (!response?.ok) return;
      const latest = await response.json();
      if (latest.version !== version) router.refresh();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [router, version]);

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
