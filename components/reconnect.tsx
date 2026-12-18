import { Band } from "./band";
import { ConnectApps } from "./connect-apps";

type Props = { wasConnected: boolean; returnTo: string };

/** Shown in place of a page when there is no live grant. */
export function Reconnect({ wasConnected, returnTo }: Props) {
  return (
    <Band>
      <section className="flex flex-col items-start gap-6 py-16 md:py-24">
        <h1 className="max-w-3xl text-4xl leading-[1.1] font-semibold tracking-tight text-balance md:text-6xl">
          {wasConnected ? "Access revoked" : "Connect to see your disputes"}
        </h1>
        <p className="max-w-xl text-lg leading-relaxed text-brand-muted">
          {wasConnected
            ? "Dispute Desk no longer has the access it needs, so it has stopped. Your saved drafts are safe. Reconnect when you want to carry on."
            : "It needs Stripe for the disputes and Gmail for the proof. You choose what it can do in each."}
        </p>
        <ConnectApps
          tone="marker"
          connected={false}
          label={wasConnected ? "Reconnect" : undefined}
          returnTo={returnTo}
        />
      </section>
    </Band>
  );
}
