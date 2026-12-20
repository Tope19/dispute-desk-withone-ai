# Dispute Desk

**A customer says the order never arrived and asks the bank for their money back. Dispute Desk finds the emails that prove you delivered, and sends them only when you say so.**

[Live app](https://dispute-desk-withone-ai.vercel.app) | [Run it locally](SETUP.md) | Stripe test mode only

## What it does

1. You connect Stripe and Gmail through One, and choose what the app may do.
2. A dispute appears on your dashboard, with the days left to reply.
3. The app finds emails with that customer about the order. You tick the ones to use.
4. You check the drafted reply, then send it. Nothing goes to the bank without your click.
5. You see if you won, and how much money came back.

## Why I picked it

Small shops lose money to disputes because collecting proof is slow, and the proof is often already in their inbox.

It is also a hard test of trust: the app reads private email, then does something final with money. Nobody should allow that without clear limits, and those limits are what One provides.

## How it uses One

- **Connect:** the app asks for seven actions. Five are for Stripe disputes and two are for finding and reading Gmail messages. It never asks to send or delete email.
- **Limits that hold:** if you don't allow replies to disputes, One blocks the call. The app keeps your draft and lets you download it instead. A "Try to send an email" button shows One blocking something the app never asked for.
- **Relay:** new and closed disputes reach the dashboard in seconds for my own Stripe account. Relay didn't accept a Connect user's connection as a source, so other users get updates when they open the dashboard, plus a daily check.
- **One route for every call:** [lib/one.ts](lib/one.ts) makes and logs each call, without email content.

## What I'd do with another week

1. **Talk to five shop owners.** I haven't tested the idea with merchants yet.
2. **Add stronger proof:** Shopify orders and courier tracking. Today it only finds emails in the Gmail you connect.
3. **Support photos and PDFs** as proof.

The bigger idea is one engine for payment disputes, with more places to find proof and the same approval step before anything is sent.
