"use client";

import { ConnectButton } from "@withone/connect/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

const TONES = {
  primary: {
    accent: "var(--primary)",
    accentText: "var(--primary-foreground)",
  },
  marker: { accent: "var(--color-marker)", accentText: "var(--color-ink)" },
  ink: { accent: "var(--color-ink)", accentText: "var(--color-paper)" },
};

type Props = {
  connected: boolean;
  label?: string;
  /** Opens this app first on One's page. */
  openApp?: string;
  /** The path to come back to. */
  returnTo?: string;
  /** "marker" stands out on the green band, "ink" on the yellow one. */
  tone?: keyof typeof TONES;
};

export function ConnectApps({
  connected,
  label = "Connect Stripe and Gmail",
  openApp,
  returnTo,
  tone = "primary",
}: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-start gap-3">
      <ConnectButton
        authorizeUrl="/api/one/authorize"
        logos={["stripe", "gmail"]}
        label={label}
        {...TONES[tone]}
        openApp={openApp}
        returnTo={returnTo}
        connected={connected}
        onSuccess={() => router.refresh()}
        onError={setError}
      />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
