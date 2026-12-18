import { CheckIcon, ProhibitIcon } from "@phosphor-icons/react/dist/ssr";
import type { ActivityGroup } from "@/lib/activity";
import { actionLabel, APP_NAMES, type AppGrant } from "@/lib/grant";
import type { App } from "@/lib/one-actions";
import { FenceTest } from "./fence-test";

export const ONE_DASHBOARD = "https://app.withone.ai";

const OUTCOMES = { ok: "Allowed", blocked: "Blocked by One", error: "Failed" };
const CARD = "flex flex-col gap-4 rounded-2xl border bg-card p-5";

const formatTime = (date: Date) =>
  `${date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  })} UTC`;

function OneLink({ children }: { children: string }) {
  return (
    <a
      className="font-medium underline"
      href={ONE_DASHBOARD}
      target="_blank"
      rel="noreferrer"
    >
      {children}
    </a>
  );
}

function Grant({ app, connected, actions }: AppGrant) {
  return (
    <div>
      <h3 className="font-semibold">{APP_NAMES[app]}</h3>
      {connected ? (
        <ul className="mt-1 flex flex-col gap-1 text-sm">
          {actions.map(({ label, allowed }) => {
            const Icon = allowed ? CheckIcon : ProhibitIcon;
            return (
              <li key={label} className="flex items-center gap-2">
                <Icon
                  aria-hidden
                  weight="bold"
                  className={allowed ? "text-primary" : "text-destructive"}
                />
                {label}
                <span className={allowed ? "sr-only" : "text-muted-foreground"}>
                  {allowed ? "allowed" : "(not allowed)"}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Not connected</p>
      )}
    </div>
  );
}

type Props = { grants: AppGrant[]; activity: ActivityGroup[] };

/** What Dispute Desk may do, proof of the limit, and what it has done. */
export function TrustPanel({ grants, activity }: Props) {
  return (
    <>
      <section className={CARD}>
        <h2 className="text-lg font-semibold">Your access in One, right now</h2>
        {grants.map((grant) => (
          <Grant key={grant.app} {...grant} />
        ))}
        <p className="text-sm text-muted-foreground">
          <OneLink>Open One</OneLink> to narrow or revoke it, under Agents and
          access. Changes apply from the next call.
        </p>
      </section>

      <FenceTest className={CARD} />

      <section className={CARD}>
        <h2 className="text-lg font-semibold">What it did lately</h2>
        <ul className="flex flex-col gap-3 text-sm">
          {activity.map(({ latest, count }) => (
            <li key={latest.id}>
              <span className="font-medium">
                {APP_NAMES[latest.app as App] ?? "One"}:{" "}
                {actionLabel(latest.action)}
              </span>
              {count > 1 && ` (${count} times)`}
              <span className="block text-muted-foreground">
                <span
                  className={
                    latest.outcome === "ok"
                      ? ""
                      : "font-semibold text-destructive"
                  }
                >
                  {OUTCOMES[latest.outcome]}
                </span>
                {", "}
                <time dateTime={latest.createdAt.toISOString()}>
                  {formatTime(latest.createdAt)}
                </time>
              </span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">
          One keeps its own record. <OneLink>Compare them</OneLink> on Dispute
          Desk&apos;s Activity tab.
        </p>
      </section>
    </>
  );
}
