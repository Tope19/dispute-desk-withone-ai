# Dispute Desk

**A customer says the order never arrived and asks the bank for their money back. Dispute Desk finds the emails that prove you delivered, and sends them only when you say so.**

**[Open the live app](https://dispute-desk-withone-ai.vercel.app)**

Built on [One](https://withone.ai): One Connect for access, its trust controls for safety, and One Relay for events. It runs in Stripe **test mode** only.

## What it does

1. **Connect** Stripe and Gmail on One's page. You choose what the app may do.
2. **A dispute arrives.** It appears on the dashboard with the amount, the claim and the days left to reply.
3. **Pick your proof.** The app searches Gmail for that one customer around the order date: order confirmed, payment received, on the way, delivered. Nothing is ticked for you.
4. **Check the reply.** A draft is written from a template for the type of claim. You can edit it.
5. **Save or send.** "Save without sending" can be changed later. "Send to the bank" is final, so it asks once more.
6. **See the result.** Won or lost, and how much money came back.

## Why this use case

One is the trust layer between apps and a person's accounts. The best way to show that is a job where trust is the whole problem.

- **Who it's for:** small online shops that take card payments with Stripe and deal with orders over Gmail.
- **The problem:** a dispute takes the money straight away, and the shop has days to prove its side. The proof is in the inbox, but collecting it is slow, so many shops give up.
- **Why it needs One:** an app has to read your email, then do something final with your payments. Nobody should give that access without clear limits.
- **What it adds to One's examples:** most stop at connecting. This one also shows a blocked call, access that was narrowed, and access that was turned off, as normal parts of a product.

I compared five ideas by user impact, value to One and feasibility. An invoice chaser was strong but is already One's own example. Release notes had a thin trust story. Away Mode (access that ends by itself) needs an app to revoke its own access. Lead replies are a crowded space. The comparison is in [PLAN.md](PLAN.md).

## How it uses One

**Connect, in key mode.** A `ConnectButton` and two routes ([app/api/one](app/api/one/[action]/route.ts)). The app is described in [one.connect.ts](one.connect.ts), and asks for seven actions:

| App | Action | Why |
|---|---|---|
| Stripe | List disputes, get a dispute | Find cases and their deadlines |
| Stripe | Get a charge, get a customer | Know who paid, for what, and when |
| Stripe | Update a dispute | Save or send your reply |
| Gmail | List messages, get a message | Find proof for one customer |

It never asks to send, delete or draft email.

**One door.** Every call goes through `callOne` in [lib/one.ts](lib/one.ts). It logs the outcome and turns One's answers into typed errors.

**When you allow less, it still works.** If you don't allow "Update a dispute", One answers `blockedByGrant`. The app says so, keeps your reply, and lets you download it to send yourself.

**Test the fence.** A button tries something the app never asked for, sending an email, and shows One's live `403` and the request id.

**Turning off access.** The next call fails, and the page becomes "You turned off access" with a way back.

**Events.** One Relay needs an ordinary One key. A Connect end user's connection answered `403` as a relay source, so:

- the Relay receiver ([app/api/relay/stripe](app/api/relay/stripe/route.ts)) covers my own Stripe account;
- everyone else is covered by a daily cron job, by opening the dashboard, and by "Check for updates".

Setup is in [scripts/relay-setup.md](scripts/relay-setup.md).

## Trust and privacy

- **Nothing is sent without a click.** Sending also needs the confirm dialog, and a token tied to the exact text you reviewed. Events and cron jobs can only create cases and count emails.
- **Email bodies are never fetched.** The app reads headers and Gmail's short preview, and stores the preview only for emails you tick. It deletes those previews once the reply is sent.
- **One customer at a time.** Searches cover one address, 30 days either side of the payment, and order words.
- **Every call is on the record,** without email content or payloads.
- **Test mode is enforced.** Live disputes are skipped, and refused before any write.

## What it doesn't cover

- Only card payments taken through Stripe. Not PayPal, bank transfers or cash.
- Only proof in the Gmail account you connect. If order emails are sent from a shop system and never reach that inbox, the app can't find them.
- "It never arrived" is the strongest case. Claims such as "I didn't make this payment" or "it was faulty" get a draft too, but usually need other proof.
- Text only. Photos, PDFs and signatures must be added in Stripe.
- It improves the reply. The bank still decides.

## How I would measure success

- **For shops:** minutes from dispute to reply, no missed deadlines, money recovered.
- **For trust:** how many suggested emails people leave out (a sign they use the control), and whether people who allow less still get value.
- **For One:** a developer can clone and run it quickly, and nothing crashes when access is blocked or turned off.

To validate it, I would ask three to five shop owners: "Would you connect your Gmail to this?" and "Which emails should it never touch?"

## Run it locally

You need Node 24, a Postgres database ([Neon](https://neon.com) works), a [One](https://withone.ai) account with its CLI signed in, a Stripe account in test mode, and Gmail.

```bash
git clone https://github.com/Tope19/dispute-desk-withone-ai.git
cd dispute-desk-withone-ai
npm install
cp .env.example .env.local      # add DATABASE_URL and SESSION_SECRET
one connect create              # approve the app, then paste its two secrets into .env.local
npm run db:migrate
npm run dev
```

Open <http://localhost:3000> and connect. `npm run verify:grant` then checks that allowed calls work and that One blocks sending email.

**Make a test dispute.** In Stripe test mode, create a customer with an email address you control, such as `you+buyer@gmail.com`. Charge them with card `4000 0000 0000 0259`, and put the order number in the description.

**Add the proof.** From the Gmail account you connected, send that address three emails: "Order confirmed", "Your order is on the way" and "Your order was delivered".

**See a win.** In test mode, Stripe closes the case as won when the reply is exactly `winning_evidence` and no emails are ticked.

**Deploying.** Add `https://<your app>/api/one/callback` to `redirectUris` in `one.connect.ts`, run `one connect create` again, and set `ONE_REDIRECT_URI` to the same address. They must match exactly.

## Engineering notes

- Next.js App Router, strict TypeScript, Tailwind with shadcn/ui, Drizzle on Postgres.
- `npm test` covers sign-off, errors, events, email matching and drafts, against an in-memory Postgres.
- CI runs lint, types, tests and a build without secrets on every pull request.
- zod checks request bodies, signed events, environment variables and replies from Stripe and Gmail.
- Events are checked by signature and handled once per Stripe event id. A failure releases the id, so One can retry.

## Scope cuts I made on purpose

- **No AI-written replies.** Templates are predictable, and wrong claims to a bank are costly.
- **No Slack alerts.** One more permission for little extra value here.
- **No user accounts.** A signed cookie links a browser to its access, so a new browser means connecting again.
- **No file uploads,** for now.

## Where this could go

This demo is one path through a bigger idea: an engine for payment disputes. The steps stay the same wherever the proof lives:

**A dispute arrives → collect proof → a person approves → send → track the result**

Gmail is the first source of proof, and Stripe is the first place it goes. Next would be:

1. **Shopify and delivery companies,** because tracking and proof of delivery are stronger than email text.
2. **An API for custom shops,** so any store can send its order and delivery records.
3. **Other payment providers.**

Each new source is another connection with its own limits, so One matters more as the engine grows.

**What exists today:** the case flow, approval before sending, the activity log, events, and one route for every call to One. Finding and storing proof is still written for Gmail, and sending is written for Stripe. A shared layer for sources of proof would come first.

**Who it would serve first:** small and mid-sized online shops. Larger companies would also need automation rules, team roles and reports.

**What already exists:** Stripe's [Smart Disputes](https://docs.stripe.com/disputes/smart-disputes) prepares evidence from data Stripe has, and services such as [Chargeflow](https://www.chargeflow.io) automate chargebacks. Dispute Desk differs in using proof from the shop's own accounts, with the owner choosing what is shared and approving each reply. I haven't yet tested with shop owners whether that is enough to make them choose it.

## With more time

- Photos and PDFs as evidence.
- **Away Mode:** access with an end date.
- An agent that prepares replies within one user's access, with sending still behind a click.
- Win rates by type of claim.
