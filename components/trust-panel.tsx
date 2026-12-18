import type { Activity } from "@/lib/activity";
import { actionLabel, APP_NAMES, type AppGrant } from "@/lib/grant";
import type { App } from "@/lib/one-actions";
import { FenceTest } from "./fence-test";

export const ONE_DASHBOARD = "https://app.withone.ai";

const OUTCOMES = { ok: "Allowed", blocked: "Blocked by One", error: "Failed" };

const formatTime = (date: Date) =>
  `${date.toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  })} UTC`;

function Grant({ app, connected, actions }: AppGrant) {
  return (
    <div>
      <h4 className="font-medium">{APP_NAMES[app]}</h4>
      {connected ? (
        <ul className="text-sm">
          {actions.map(({ label, allowed }) => (
            <li key={label} className={allowed ? "" : "opacity-70"}>
              {label}: {allowed ? "allowed" : "not allowed"}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm">Not connected</p>
      )}
    </div>
  );
}

type Props = { grants: AppGrant[]; activity: Activity[] };

export function TrustPanel({ grants, activity }: Props) {
  return (
    <section
      aria-labelledby="trust-title"
      className="flex flex-col gap-8 border-t border-foreground/10 pt-8"
    >
      <h2 id="trust-title" className="text-lg font-semibold">
        What Dispute Desk can do
      </h2>

      <section className="flex flex-col gap-3">
        <h3 className="font-semibold">Your access in One, right now</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {grants.map((grant) => (
            <Grant key={grant.app} {...grant} />
          ))}
        </div>
        <p className="text-sm">
          To narrow or revoke it,{" "}
          <a
            className="underline"
            href={ONE_DASHBOARD}
            target="_blank"
            rel="noreferrer"
          >
            open One
          </a>{" "}
          and go to Agents and access. Changes apply from the next call.
        </p>
      </section>

      <FenceTest />

      <section className="flex flex-col gap-3">
        <h3 className="font-semibold">What it has done</h3>
        <ul className="divide-y divide-foreground/10 text-sm">
          {activity.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-wrap justify-between gap-x-4 py-2"
            >
              <span>
                {APP_NAMES[entry.app as App] ?? "One"}:{" "}
                {actionLabel(entry.action)}
              </span>
              <span>
                <span className={entry.outcome === "ok" ? "" : "font-medium"}>
                  {OUTCOMES[entry.outcome]}
                </span>
                {" · "}
                <time
                  dateTime={entry.createdAt.toISOString()}
                  className="opacity-70"
                >
                  {formatTime(entry.createdAt)}
                </time>
              </span>
            </li>
          ))}
        </ul>
        <p className="text-sm">
          One keeps its own record of every call.{" "}
          <a
            className="underline"
            href={ONE_DASHBOARD}
            target="_blank"
            rel="noreferrer"
          >
            Compare it in One
          </a>
          , on Dispute Desk&apos;s Activity tab.
        </p>
      </section>
    </section>
  );
}
