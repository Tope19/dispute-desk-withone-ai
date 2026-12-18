"use client";

import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";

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
    <button
      type="button"
      disabled={syncing}
      onClick={() => startSync(() => router.refresh())}
      className="self-start rounded-lg border border-foreground/40 px-4 py-2 text-sm font-medium disabled:opacity-60"
    >
      {syncing ? "Syncing…" : "Sync now"}
    </button>
  );
}
