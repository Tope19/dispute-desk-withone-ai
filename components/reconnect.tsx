import { Band } from "./band";
import { ConnectApps } from "./connect-apps";

type Props = { wasConnected: boolean; returnTo: string };

/** Shown in place of a page when there is no live grant. */
export function Reconnect({ wasConnected, returnTo }: Props) {
  return (
    <Band>
      <section className="flex flex-col items-start gap-6 py-16 md:py-24">
        <h1 className="max-w-3xl text-4xl leading-[1.1] font-semibold tracking-tight text-balance md:text-6xl">
          {wasConnected
            ? "You turned off access"
            : "Connect your shop to start"}
        </h1>
        <p className="max-w-xl text-lg leading-relaxed text-brand-muted">
          {wasConnected
            ? "Dispute Desk has stopped, because it can no longer see your accounts. Your saved replies are safe. Connect again when you are ready."
            : "It uses Stripe to see who wants their money back, and Gmail to find your proof. You choose what it can do."}
        </p>
        <ConnectApps
          tone="marker"
          connected={false}
          label={wasConnected ? "Connect again" : undefined}
          returnTo={returnTo}
        />
      </section>
    </Band>
  );
}
