# Dispute Desk: project rules for Claude Code

Dispute Desk is a take-home for One (withone.ai): a micro app showing One Connect, trust and events. When a Stripe dispute opens, it builds evidence from emails the user picks and files it with Stripe only after sign-off. Read `PLAN.md` before any task and work in the order of its prompts.

## Rules
- TypeScript strict, Next.js App Router, Tailwind + shadcn/ui, zod, Drizzle, vitest. Small, readable code; reviewers will read it.
- **All calls to One go through `callOne` in `lib/one.ts`.** No other file imports the One client.
- Log every One call to `activity_log` (never payloads or email content). `blockedByGrant` becomes `BlockedByGrantError`; a revoked or missing grant becomes `GrantRevokedError`. The UI degrades gracefully and never crashes.
- **Never save or file dispute evidence without an explicit user click.** Filing (`submit=true`) also needs the confirm dialog. Relay and cron may only create cases and suggestions.
- **Email privacy:** search Gmail with narrow queries only. Nothing is pre-selected. Never store email bodies; store only message ids and excerpts the user approved.
- Least privilege: Stripe dispute/charge/customer read + update dispute; Gmail search + get message. Don't widen the permission set without asking me.
- Secrets (`ONE_CLIENT_SECRET`, `ONE_CONNECT_KEY`, relay signing secret) live only in server env vars. Never ask me to paste them into chat, never log them, never send them to the client.
- Don't guess One action IDs or SDK signatures. Look them up with the one-connect skill, the One CLI (`--agent`) or the package types.
- Stripe is in **test mode** only.
- The taste skill is for the landing page only, built as a route inside this Next.js app, not as a static export or standalone HTML.
- Validate request bodies and webhooks with zod. Dedupe relay events by id. Keep CI (lint, typecheck, test) green.
## Git workflow (reviewers will read the history)
- Use **Conventional Commits**: `type(scope): summary` in the imperative, lower case, no full stop, ≤ 72 chars. Types: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `ci`, `style`, `perf`. Examples: `feat(evidence): map gmail messages to stripe evidence fields`, `fix(relay): dedupe stripe events by id`, `test(rebuttal): cover product_not_received template`.
- Add a short body when the *why* isn't obvious (wrap at 72 chars).
- **One logical change per commit.** Don't mix formatting, refactors and features. Never commit secrets, `.env*` files (except `.env.example`) or generated junk.
- Before every commit: lint, typecheck and tests pass.
- Work on a short-lived branch per PLAN.md prompt (`feat/connect-setup`, `feat/evidence-builder`, …). Open a PR into `main` with a short description, then merge. This keeps the history readable as a story.
- **Push after every completed step.** Never force-push `main`, and never rewrite history that's already pushed.
- Show me the proposed commit message(s) before committing if a step touched more than one concern.