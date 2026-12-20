# Dispute Desk

**An engine for resolving payment disputes and refunds. It collects the proof, a person approves it, and only then does anything get sent.**

[Live app](https://dispute-desk-withone-ai.vercel.app) | [Run it locally](SETUP.md) | Stripe test mode only

## What it does

Any company that takes payments gets customers asking for their money back. Someone has to check what really happened, and the proof is spread across different tools.

This demo shows one case from start to finish: a small shop whose customer tells the bank, "It never arrived."

1. The dispute appears on the dashboard, with the days left to reply.
2. The app finds the order emails in Gmail. The owner ticks the ones to use.
3. It drafts a reply. Nothing is sent until the owner approves it.
4. The dashboard shows whether the case was won, and how much money came back.

## Why I picked it

**The problem grows with the company.** A small shop loses money because collecting proof is slow. A company handling thousands of orders or subscriptions has the same problem every day, across more tools and teams.

**The steps stay the same. Only the proof changes:**

| The customer says | The proof |
|---|---|
| "My order never arrived" | Order emails, courier tracking |
| "I paid for an AI plan but couldn't use it" | Usage records, outages, plan limits |
| "I cancelled before you charged me" | Cancellation and billing records |

Sometimes the proof will show that the customer is right. Then the engine should recommend a refund, not a fight.

**It needs trust.** The app reads private data, then does something final with money. That is the problem One solves.

## How it uses One

- **Connect:** the app asks for seven actions: five in Stripe and two in Gmail. It never asks to send or delete email. See [one.connect.ts](one.connect.ts), the [route](app/api/one/[action]/route.ts) and the [button](components/connect-apps.tsx).
- **Limits that hold:** if you don't allow it to reply to disputes, One blocks the call. The app keeps your draft so you can send it yourself. [lib/one.ts](lib/one.ts) makes every call and turns blocked or revoked access into typed errors. The [fence test](components/fence-test.tsx) proves a limit holds.
- **Relay:** disputes in my own Stripe account reach the dashboard in seconds. Relay didn't accept a Connect user's connection, so other users' cases update when they open the dashboard, plus once a day. See the [Relay route](app/api/relay/stripe/route.ts).
- **Room to grow:** each new source of proof is another connection with its own limits.

Building something similar? See [GUIDE.md](GUIDE.md) for a step-by-step walkthrough.

## What I'd do with another week

Today it works with Stripe disputes and Gmail. Next I would:

1. **Add stronger proof:** Shopify orders and courier tracking.
2. **Add an API,** so any company can send its own order, usage or billing records.
3. **Handle refund requests** before they become bank disputes, and recommend a refund or a reply.
4. **Talk to five companies,** from small shops to larger teams, to test what they need. I haven't done this yet.
