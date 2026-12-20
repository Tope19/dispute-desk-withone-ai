# Run Dispute Desk locally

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

For live dispute events, see [scripts/relay-setup.md](scripts/relay-setup.md).
