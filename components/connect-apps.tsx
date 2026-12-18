"use client";

import { ConnectButton } from "@withone/connect/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = {
  connected: boolean;
  label?: string;
  /** Opens this app first on One's page. */
  openApp?: string;
  /** The path to come back to. */
  returnTo?: string;
};

export function ConnectApps({
  connected,
  label = "Connect Stripe and Gmail",
  openApp,
  returnTo,
}: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-start gap-3">
      <ConnectButton
        authorizeUrl="/api/one/authorize"
        logos={["stripe", "gmail"]}
        label={label}
        openApp={openApp}
        returnTo={returnTo}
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
