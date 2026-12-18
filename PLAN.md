# Dispute Desk: One take-home plan

**Due:** end of day Monday, 21 December 2026 (aim to send by Monday 2pm Lagos time)
**Deliverables:** repo link, live link and a 2–3 minute video, and a README
**One-liner:** *When a customer disputes a charge, Dispute Desk builds your evidence from your own inbox. Only the emails you pick leave it, and nothing goes to Stripe until you sign off.*

---

## 0. Product thinking first (from my interview answer)

In the interview I said I'd start with the product's core value, its users and the problems it solves. Then I'd look for friction in the current journey, pick use cases from real needs, rank them by impact, value and feasibility, and decide up front how success is measured. This plan follows those steps, and the README will too.

### 0.1 Core value of One
One is the trust layer between AI agents and a person's apps: connect once, decide per app and per action what each agent may do, revoke in one click, and every call is on the record. One checks the grant on every call. A call outside it gets `403` with `blockedByGrant: true` and never reaches the provider.

### 0.2 Who the use case is for
1. **Developers looking at One** (the main audience). They need to see a grant turned into product UX: what the user is asked for, what happens when they give less, and how events trigger work.
2. **End users:** small online merchants on Stripe (SaaS founders, Shopify-style sellers, agencies) who talk to customers over Gmail.

### 0.3 The real problem
- A chargeback takes the money out of the merchant's balance right away, plus a dispute fee. There's usually **7–21 days** to respond. Many small merchants just accept the loss because building evidence is tedious.
- The evidence that wins (order confirmations, delivery notices, the customer saying "thanks, got it") **sits in their inbox**.
- That's the trust problem: an app has to read your email to help, and it has to file something **final** with your payment provider. Nobody gives that kind of access to an app they don't trust. That's exactly what One is for.

### 0.4 Friction in One's journey that this use case closes
- Trust is *described* ("per app, per action") but rarely *shown*. Dispute Desk shows a blocked call, a narrowed grant and a revoke as normal parts of the product.
- Examples stop at *connecting*. This one shows what an app should do when the user grants **less than it asked for**: it degrades gracefully instead of breaking.
- Relay feels like plumbing until it's attached to a moment people care about, like money being taken back.

### 0.5 Candidates, ranked

| Idea | User impact | Value to One as a showcase | Feasibility by Monday | Verdict |
|---|---|---|---|---|
| **Dispute Desk** | **High**: real money and hard deadlines | **High**: reads Gmail narrowly, makes a final write to Stripe, event-driven both ways | High (Stripe test mode can create and resolve disputes) | **Build** |
| Invoice chaser (One's example) | High | High | High | Strong but not original |
| Ship Notes (Vercel deploy → changelog → Slack) | Medium | Medium: the trust story is thin | High | Backup |
| Away Mode (time-boxed access while on leave) | Medium | High: novel trust idea | Low: depends on an app revoking its own access | Mention under "next week" |
| Lead instant-reply (form → CRM → draft) | Medium | Medium | Medium | Crowded space |

### 0.6 What success looks like
**For the end user:**
- Time from dispute opened to evidence ready: minutes, not days.
- Deadlines missed: **zero** (countdown + Relay alert).
- Win rate and **money recovered**, shown on the dashboard.

**For trust:**
- Share of suggested emails the user *excluded* before filing. This shows people actually use the control.
- Users who connect with narrowed access still get value (they can still download the evidence pack).

**For One as a showcase:**
- A developer can clone and run it in under 15 minutes.
- Zero crashes on `blockedByGrant` or a revoked grant.
- Clicks from the published use case through to the Connect docs, plus forks of the repo.

**How I'd validate it:** talk to 3 to 5 Stripe merchants. Ask "would you connect your Gmail to this?" and "which emails would you never let it touch?" The answers shape the defaults for what Gmail access the app asks for.

---

## 1. What the app does

1. **Landing page** (built with the taste skill): the hero line, a 3-step "how it works", a **"What Dispute Desk asks for, and what it never touches"** card, and the `ConnectButton`.
2. **Connect** through One's hosted page:
   - **Stripe:** custom actions for reading disputes, charges and customers, plus **update dispute** (save or file evidence).
   - **Gmail:** custom actions for **search and read messages only**. No sending, no deleting, no drafting. Say this proudly on the landing page.
   - **Slack** (optional): post a message, for alerts.
3. **A dispute arrives** (Stripe `charge.dispute.created` via Relay) → a new **case** appears live, with amount, reason, customer and a **deadline countdown** (`evidence_details.due_by`).
4. **Evidence builder:**
   - It follows the dispute to the charge and then the customer (email, name, date, description).
   - It searches Gmail with narrow queries: the customer's address, within a window around the charge date, plus keywords like receipt, order, shipped, delivered and tracking.
   - It sorts the results into Stripe evidence fields (customer communication, receipt, shipping documentation, and so on) and shows snippets.
   - **The user ticks each email to include.** The rule is "Only what you tick leaves your inbox." This is trust at the level of individual data, not only access.
   - It drafts the rebuttal text from a template for each dispute reason (fraudulent, product not received, subscription cancelled, duplicate, and others). An LLM draft is optional, behind a flag.
5. **Two-step sign-off:**
   - **"Save to Stripe"** stores the evidence without submitting it (`submit=false`).
   - **"File with Stripe"** submits it (`submit=true`). A confirm screen says "This is final. Stripe sends it to the card issuer and you can't edit it after."
6. **Graceful degradation (the key demo moment):** the user narrows Stripe to read-only on One's page, then clicks Save. One returns `blockedByGrant`. Dispute Desk shows: *"Your One grant lets Dispute Desk read Stripe, not write. Download the evidence pack and file it yourself, or allow 'Update dispute' in One →"*. Downloading the evidence pack still works.
7. **"Test the fence"** (unique touch for the developer audience): a small button in the trust panel attempts one action Dispute Desk *never asked for*, Gmail send. It shows One's live `403 blockedByGrant` response with the request ID. It's proof, not just a promise.
8. **Trust panel:** what One allows per app (live), what Dispute Desk has done (activity log, every call with outcome ok/blocked/error), a link to the One Activity tab, and Revoke (a link to the One dashboard plus a full-page "Access revoked, reconnect" state).
9. **Outcome:** `charge.dispute.closed` via Relay → a **Won/Lost** badge and a **"Recovered so far"** total on the dashboard.

**Privacy by design:** don't store email bodies. Store only message IDs and the excerpts the user approved, and delete excerpts after filing. Say so in the README.

---

## 2. Stack and structure

- **Next.js (App Router) + TypeScript strict**, Tailwind + shadcn/ui, **Vercel**. This matches `@withone/connect`, which is a TypeScript package with a React button, and One's own stack.
- **Neon Postgres + Drizzle.** Store the per-user `cu_…` reference, cases, approved excerpts, the activity log and relay event IDs (for dedupe).
- **zod** for every request body and incoming webhook payload; **vitest** for tests; **GitHub Actions CI** (lint, typecheck, test).
- **App identity:** a signed-cookie session. One's hosted page handles who the person is. Note this as a deliberate scope cut.

```
app/
  (marketing)/page.tsx            landing page (taste skill)
  dashboard/page.tsx              cases list, trust panel, recovered total
  cases/[id]/page.tsx             evidence builder, sign-off
  api/one/authorize/route.ts      from the Connect skill
  api/one/callback/route.ts       from the Connect skill
  api/cases/route.ts              list/sync disputes
  api/cases/[id]/evidence/route.ts  Gmail search → suggestions
  api/cases/[id]/save/route.ts    submit=false
  api/cases/[id]/file/route.ts    submit=true (requires confirm token)
  api/fence/route.ts              "Test the fence"
  api/relay/stripe/route.ts       Relay url-action receiver (verify, dedupe)
lib/
  one.ts          the ONLY place that calls One; logs every call; typed errors
  evidence.ts     map emails → Stripe evidence fields (unit tested)
  rebuttal.ts     templates per dispute reason (unit tested)
  gmail-query.ts  build narrow search queries (unit tested)
db/schema.ts
one.connect.ts
```

---

## 3. Schedule

### Friday, 18 Dec (today): test build to remove unknowns, about 4 hours
1. Sign up at app.withone.ai. Connect your **Stripe test-mode** account and Gmail in One.
2. `npx create-next-app dispute-desk --ts --tailwind --app`, init the repo (public on GitHub), and add `CLAUDE.md` + `PLAN.md`.
3. Run the Connect skill (prompt A). You type `ONE_CLIENT_SECRET` and `ONE_CONNECT_KEY` into `.env.local` yourself, **never into the chat**.
4. Prove One's "done when" checks: the button connects; `listConnections` returns Stripe + Gmail; a call inside the grant returns ok; one outside returns `blockedByGrant`.
5. **Check that the actions exist in One:** Stripe list/retrieve dispute, retrieve charge and customer, update dispute; Gmail search and get message. Use the CLI or skill to find the action IDs. If "update dispute" isn't available, drop filing and make "download the evidence pack + open in Stripe" the final step.
6. **Relay check (biggest unknown):** can a *Connect end user's* Stripe connection be a Relay source, or only your own? Try `charge.dispute.created` with a `url` action.
   - If it works: build it Sunday.
   - If not: demo it on your own connection, add a "Sync" button + Vercel Cron polling as the fallback for end users, and be honest in the README.
   - If you're stuck, email Paul today.
7. **Make test disputes:** in Stripe test mode, a payment with card `4000 0000 0000 0259` creates a dispute. Use a customer email you control (`you+buyer@gmail.com`). Then send yourself 2–3 realistic emails from that address: an order confirmation, a "shipped, here's tracking" and a "got it, thanks!". These are your evidence.
8. Check in Stripe's testing docs which magic text makes a test dispute **win** or **lose** when submitted. Use the win case in the video.

### Saturday, 19 Dec: core product
- `lib/one.ts` wrapper → cases list → evidence builder (Gmail search, ticking, mapping) → rebuttal templates → save/file → graceful degradation → trust panel → "Test the fence" → revoked state → unit tests.

### Sunday, 20 Dec: events, landing page, deploy
- Relay receiver for created/closed events (or the cron fallback) → live case appears → Won/Lost + Recovered total.
- Landing page with the taste skill (prompt G) and the dashboard design pass (prompt H).
- Deploy to Vercel. Register the **production redirect URI** exactly (character for character, https). Set env vars. Run the whole flow end to end on production in a fresh browser profile.

### Monday, 21 Dec: package and send
- CI green → README → record the video → clone fresh and follow your own README → send by early afternoon.

---

## 4. Claude Code prompts, in order

Run them one at a time and commit after each one works.

**A. Connect setup**
> Use the one-connect skill to add One Connect to this Next.js app. Install `@withone/connect`, describe the app in `one.connect.ts` (name "Dispute Desk", reason: "Builds chargeback evidence from emails you choose; you approve before anything is filed"). Ask for Stripe custom actions: list and retrieve disputes, retrieve charges and customers, update dispute. Ask for Gmail custom actions: search messages and get message only. Run `one connect create`, use key mode with `lib/one.ts`, the two routes and a `ConnectButton`. Leave `ONE_CLIENT_SECRET` and `ONE_CONNECT_KEY` empty for me to fill in. Then write `scripts/verify-grant.ts` proving: listConnections works, a call inside the grant is ok, and a Gmail send returns blockedByGrant.

**B. The One wrapper + foundations**
> Make every call to One go through `callOne(userId, app, action, input)` in `lib/one.ts`. Log each call to `activity_log` (time, app, action, outcome ok/blocked/error, request id, short message; never payloads). Map `blockedByGrant` to `BlockedByGrantError` and revoked or missing grants to `GrantRevokedError`. Add zod env validation, the Drizzle schema (users, cases, evidence_items, activity_log, relay_events), vitest, and a GitHub Actions workflow running lint, typecheck and tests.

**C. Cases**
> Look up the exact One action IDs for Stripe disputes. Build `/api/cases` to list the user's disputes with amount, currency, reason, status, customer and `due_by`, and a dashboard showing them as cases with a deadline countdown (red under 72 hours) and a "Recovered so far" total from won disputes.

**D. Evidence builder**
> On `/cases/[id]`, follow dispute → charge → customer. In `lib/gmail-query.ts`, build narrow Gmail queries (customer address, ±30 days around the charge, keywords receipt/order/shipped/delivered/tracking). Search via One, show results as cards with sender, date and snippet. Map each to a Stripe evidence field in `lib/evidence.ts`. The user ticks which to include; nothing is included by default. Store only message ids and approved excerpts. Draft rebuttal text from `lib/rebuttal.ts` templates per dispute reason. Write unit tests for the query builder, the mapping and the templates.

**E. Sign-off and degradation**
> Add "Save to Stripe" (update dispute, submit=false) and "File with Stripe" (submit=true), which needs a confirm dialog that says the submission is final. On BlockedByGrantError, keep everything, show the banner from PLAN.md section 1 step 6, and offer "Download evidence pack" (a clean printable page or PDF) plus a link to the dispute in the Stripe dashboard. Never file without an explicit click on the confirm dialog.

**F. Trust panel + fence + revoke**
> Build the trust panel: live grant per app, activity feed from `activity_log`, link to the One Activity tab, and Revoke with a link to the One dashboard. Add a "Test the fence" button that calls `/api/fence`, which attempts Gmail send (never granted) and shows One's blocked response. Add a full-page "Access revoked, reconnect" state for GrantRevokedError.

**G. Landing page (taste skill)**
> Use the taste skill to design the landing page at `app/(marketing)/page.tsx` **inside this Next.js app, not as a static export or a separate HTML file.** Product: Dispute Desk (see PLAN.md section 1). Sections: hero with the one-liner and ConnectButton; how it works in 3 steps; "What it asks for, and what it never touches"; a product shot of the evidence builder; footer with "Built on One". Use real screenshots of our UI instead of stock photos. Keep the dashboard out of scope for this skill.

**H. Dashboard design pass**
> Bring the dashboard and case pages up to the landing page's standard, using shadcn/ui and the same palette and type: empty states, skeletons, toasts, mobile layout, accessible contrast, focus states. Calm and trustworthy, a fintech feel.

**I. Relay / events**
> Add `/api/relay/stripe`: verify the signing secret, dedupe by event id, and for `charge.dispute.created` create a case and start evidence suggestions (never save or file). For `charge.dispute.closed`, mark it won or lost and update the recovered total. Write `scripts/relay-setup.md` with the exact One CLI commands. If relay sources can't be end-user connections, also add a Vercel Cron route and a "Sync now" button that do the same thing by polling.

**J. Hardening review**
> Review for: secrets reaching the client, email bodies stored anywhere, any path that saves or files without a click, missing zod validation, missing error and empty states, and redirect or env issues on Vercel. Fix and list what changed.

---

## 5. README template

1. **Dispute Desk** + one-liner + GIF + live link + video link
2. **What it does**: the flow in short
3. **Why I picked it**: One's core value → who it's for → the problem (money, deadlines, evidence in the inbox) → the gap in One's showcase → candidates ranked by impact, value and feasibility
4. **How it uses One**: Connect (key mode, button + two routes), the exact permission set and why each action is needed, `callOne` wrapper, `blockedByGrant` → graceful degradation, Test the fence, revocation, Relay (or the fallback, stated honestly)
5. **Trust and privacy by design**: least privilege, per-email consent, two-step final filing, no email bodies stored, activity log
6. **How success would be measured**, and how I'd validate with merchants
7. **Run it locally**: env vars, Stripe test dispute card, seeding evidence emails, redirect URI
8. **Engineering notes**: tests, CI, typed errors, zod, idempotent webhooks
9. **With another week:**
   - **Away Mode** as a second use case: time-boxed access that ends itself.
   - Upload attachments (receipts, PDFs) as Stripe file evidence.
   - An agent mode via `getMcpToken` (15-minute token, one user's grant), with filing still gated by approval.
   - More evidence sources (Shopify orders, shipping APIs) and win-rate analytics by dispute reason.
10. **Scope cuts I made on purpose**