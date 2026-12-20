# Add One Connect to a Next.js app

This is how Dispute Desk does it. Snippets are shortened, and each link has the full code. To run this app, see [SETUP.md](SETUP.md).

## 1. Ask for exact actions

Run `npm install @withone/connect`, then describe your app in [one.connect.ts](one.connect.ts). Ask only for what you use: it is easier to approve, and limits the damage if something goes wrong.

```ts
export default defineConnectApp({
  name: "Dispute Desk",
  redirectUris: ["http://localhost:3000/api/one/callback"],
  ask: {
    gmail: {
      access: "custom",
      actions: ["listAUserSGmailMessages", "getAUserSGmailMessage"],
    },
  },
});
```

Run `one connect create` and approve the app. Paste the two secrets into `.env.local`, and keep them on the server.

## 2. Add the routes and the button

[One route file](app/api/one/[action]/route.ts) handles both `authorize` and `callback`. The [button](components/connect-apps.tsx) opens One's page.

```tsx
export const GET = (request: Request) => handleConnectRoute(request);

<ConnectButton authorizeUrl="/api/one/authorize" onSuccess={() => router.refresh()} />
```

One needs two things from you: a [session](lib/session.ts) that says who the user is, and a [store](lib/user-store.ts) that keeps one string per user.

## 3. Send every call through one function

[lib/one.ts](lib/one.ts) is the only file that uses the One client. It logs each call, and turns One's answers into [typed errors](lib/one-errors.ts).

```ts
const connection = connections.find(({ platform }) => platform === app);
if (!connection) throw new GrantRevokedError(app);

const result = await one().runAction(userId, { connectionKey: connection.key, ...action });
if (result.blockedByGrant) throw new BlockedByGrantError(app, action, requestId);
```

Plan for both errors. If a call is blocked, keep the user's work and say what to allow. If access was revoked, offer to connect again.

## 4. Receive events through Relay

The [route](app/api/relay/stripe/route.ts) checks the signature on the raw body before reading it. One doesn't remove repeats, so [lib/relay.ts](lib/relay.ts) saves each event id.

```ts
const body = await request.text();
if (!isSigned(body, request.headers.get("x-relay-signature"), secret)) return unauthorized();

const claimed = await db().insert(relayEvents).values({ id, eventType }).onConflictDoNothing().returning();
if (claimed.length === 0) return "duplicate";
```

When we tried it, Relay didn't accept a Connect user's connection as a source. It worked with our own, so other users are covered by a [daily check](app/api/cron/sync/route.ts). Setup is in [relay-setup.md](scripts/relay-setup.md).

## 5. Prove a limit holds

[lib/fence.ts](lib/fence.ts) tries something the app never asked for. The empty body means nothing could be sent even if the limit failed.

```ts
await callOne(userId, "gmail", "sendEmail", { body: {} }); // must throw BlockedByGrantError
```

Run `npm run verify:grant` to check it from the terminal, or use the [button](components/fence-test.tsx) on the dashboard.
