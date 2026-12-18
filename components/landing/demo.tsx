"use client";

import { useState, type ReactNode } from "react";
import { EmailChoices } from "@/components/email-choices";
import { EvidenceSummary } from "@/components/evidence-summary";
import { DisputeSlip } from "@/components/landing/slips";
import { evidenceFieldFor, type Email } from "@/lib/evidence";
import { draftRebuttal } from "@/lib/rebuttal";
import { buildStripeEvidence } from "@/lib/stripe-evidence";

const SHOP = "Fernway Lighting <orders@fernway.example>";
const CUSTOMER = "Priya Raman <priya.raman@mail.example>";
const CUSTOMER_EMAIL = "priya.raman@mail.example";

const SAMPLE: Email[] = [
  {
    id: "delivered",
    from: SHOP,
    to: CUSTOMER,
    subject: "Order #2208 was delivered",
    date: "2026-11-06T14:12:00Z",
    snippet:
      "Your walnut desk lamp was delivered and signed for at the front door.",
  },
  {
    id: "thanks",
    from: CUSTOMER,
    to: SHOP,
    subject: "Re: Order #2208 was delivered",
    date: "2026-11-07T09:31:00Z",
    snippet: "Got it, thank you! It looks great on my desk.",
  },
  {
    id: "personal",
    from: CUSTOMER,
    to: SHOP,
    subject: "Holiday address",
    date: "2026-11-19T17:45:00Z",
    snippet: "For my next order, please send it to my mother's house instead.",
  },
];
const EMAILS = SAMPLE.map((email) => ({
  ...email,
  field: evidenceFieldFor(email, CUSTOMER_EMAIL),
}));

const ORDER = {
  customerName: "Priya Raman",
  description: "Order #2208: walnut desk lamp",
};

/** The app's own evidence builder, on sample emails. Sends nothing anywhere. */
export function LandingDemo() {
  const [ticked, setTicked] = useState(() => new Set<string>());
  const chosen = EMAILS.filter(({ id }) => ticked.has(id));
  const evidence = buildStripeEvidence(
    {
      ...ORDER,
      customerEmail: CUSTOMER_EMAIL,
      rebuttal: draftRebuttal({
        ...ORDER,
        reason: "product_not_received",
        amount: "$146.00",
        chargedOn: "November 2, 2026",
        fields: chosen.map(({ field }) => field),
      }),
    },
    chosen.map(({ field, snippet }) => ({
      evidenceField: field,
      excerpt: snippet,
    })),
  );

  function toggle(id: string) {
    const next = new Set(ticked);
    if (!next.delete(id)) next.add(id);
    setTicked(next);
  }

  return (
    <ol className="grid grid-cols-1 gap-x-6 gap-y-10 lg:grid-cols-[17rem_1fr_1fr]">
      <Step
        title="A dispute opens"
        body="It appears here by itself, with the claim and the time you have left."
      >
        <DisputeSlip className="w-full" />
      </Step>
      <Step
        title="You tick the proof"
        body="Try it. These are sample emails, and nothing is ticked for you."
      >
        <EmailChoices emails={EMAILS} ticked={ticked} onToggle={toggle} />
      </Step>
      <Step
        title="You sign off"
        body="Read exactly what Stripe will get. Filing is final, so it asks you twice."
      >
        <div className="rounded-lg border bg-card p-5 lg:min-h-[38rem]">
          <EvidenceSummary evidence={evidence} />
        </div>
      </Step>
    </ol>
  );
}

function Step(props: { title: string; body: string; children: ReactNode }) {
  return (
    <li className="flex min-w-0 flex-col gap-5">
      <div className="lg:min-h-20">
        <h3 className="text-xl font-semibold">{props.title}</h3>
        <p className="mt-1 text-muted-foreground">{props.body}</p>
      </div>
      {props.children}
    </li>
  );
}
