import { ConnectApps } from "./connect-apps";

type Props = { wasConnected: boolean; returnTo: string };

/** Shown in place of a page when there is no live grant. */
export function Reconnect({ wasConnected, returnTo }: Props) {
  return (
    <section className="flex flex-1 flex-col items-start justify-center gap-4">
      <h2 className="text-2xl font-semibold tracking-tight">
        {wasConnected ? "Access revoked" : "Connect to get started"}
      </h2>
      <p>
        {wasConnected
          ? "Dispute Desk no longer has the access it needs, so it has stopped. Your saved drafts are safe. Reconnect when you want to carry on."
          : "Connect Stripe and Gmail to see your disputes. You choose what Dispute Desk can do."}
      </p>
      <ConnectApps
        connected={false}
        label={wasConnected ? "Reconnect" : undefined}
        returnTo={returnTo}
      />
    </section>
  );
}
