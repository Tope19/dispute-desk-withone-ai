"use client";

import { ConnectButton } from "@withone/connect/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function ConnectApps({ connected }: { connected: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-start gap-3">
      <ConnectButton
        authorizeUrl="/api/one/authorize"
        logos={["stripe", "gmail"]}
        label="Connect Stripe and Gmail"
        connected={connected}
        onSuccess={() => router.refresh()}
        onError={setError}
      />
      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
