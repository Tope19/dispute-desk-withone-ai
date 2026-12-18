"use client";

import { useState, type ReactNode } from "react";
import { EmailChoices } from "@/components/email-choices";
import { EvidenceSummary } from "@/components/evidence-summary";
import { DisputeSlip } from "@/components/landing/slips";
import { evidenceFieldFor, type Email } from "@/lib/evidence";
import { draftRebuttal } from "@/lib/rebuttal";
import { buildStripeEvidence } from "@/lib/stripe-evidence";

const SHOP = "Maya <hello@mayabags.example>";
const CUSTOMER = "Daniel Reyes <daniel@mail.example>";
const CUSTOMER_EMAIL = "daniel@mail.example";

const SAMPLE: Email[] = [
  {
    id: "confirmed",
    from: SHOP,
    to: CUSTOMER,
    subject: "Order confirmed",
    date: "2026-11-02T10:04:00Z",
    snippet: "Thank you! We received your payment of $120.00.",
  },
  {
    id: "transit",
    from: SHOP,
    to: CUSTOMER,
    subject: "Your order is on the way",
    date: "2026-11-04T08:30:00Z",
    snippet: "The courier has picked up your brown leather bag.",
  },
  {
    id: "delivered",
    from: SHOP,
    to: CUSTOMER,
    subject: "Your order was delivered",
    date: "2026-11-06T14:12:00Z",
    snippet: "Signed for by D. Reyes at 2:12 PM.",
  },
  {
    id: "personal",
    from: CUSTOMER,
    to: SHOP,
    subject: "Another order?",
    date: "2026-11-12T17:45:00Z",
    snippet: "Do you have it in red? It is for my mom's birthday.",
  },
];
const EMAILS = SAMPLE.map((email) => ({
  ...email,
  field: evidenceFieldFor(email, CUSTOMER_EMAIL),
}));

const ORDER = {
  customerName: "Daniel Reyes",
  description: "Brown leather bag",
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
        amount: "$120.00",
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
        title="A customer asks for their money back"
        body="You see how much, why, and how long you have to reply."
      >
        <DisputeSlip className="w-full" />
      </Step>
      <Step
        title="You pick the emails"
        body="Try it. Tick an email and watch your reply change."
      >
        <EmailChoices emails={EMAILS} ticked={ticked} onToggle={toggle} />
      </Step>
      <Step
        title="You send your reply"
        body="Read it first. It asks you twice, because you can only send it once."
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
