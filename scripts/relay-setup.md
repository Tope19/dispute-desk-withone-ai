# Set up dispute events

One Relay needs an ordinary One key, so it can only listen to **your own**
Stripe connection. A Connect end user's connection answers `403`. Everyone else
is covered by the daily cron route and the "Sync now" button.

You need the One CLI signed in (`one login`) and the app deployed, because
Relay only posts to public URLs.

## 1. Create the relay

```bash
one --agent relay event-types stripe   # check the two event names
one --agent list                       # copy your Stripe connection key

one --agent relay create \
  --connection-key "<stripe connection key>" \
  --event-filters '["charge.dispute.created","charge.dispute.closed"]' \
  --description "Dispute Desk: dispute opened and closed" \
  --create-webhook
```

This registers the webhook in Stripe. If the reply has a `warning`, it didn't:
delete the relay and create it again. If you already have a relay on this
connection, reuse it (`one --agent relay list`). A second one replaces the
signing secret they share.

## 2. Set the environment variables

| Variable | Value |
|---|---|
| `RELAY_SIGNING_SECRET` | `openssl rand -hex 32` |
| `RELAY_USER_REFERENCE` | Connect in the app, then `npm run -s relay:owner` |
| `CRON_SECRET` | `openssl rand -hex 32`. Vercel sends it to the cron route. |

Redeploy after changing them.

## 3. Send the events to the app

With `RELAY_SIGNING_SECRET` set in your shell:

```bash
one --agent relay activate <relay id> --confirm-write --actions "[{
  \"type\": \"url\",
  \"url\": \"https://<your app>/api/relay/stripe\",
  \"secret\": \"$RELAY_SIGNING_SECRET\",
  \"eventFilters\": [\"charge.dispute.created\", \"charge.dispute.closed\"]
}]"
```

## 4. Check it

Create a test payment with card `4000 0000 0000 0259`, then:

```bash
one --agent relay events --platform stripe --limit 1
one --agent relay deliveries --endpoint-id <relay id>
```

The delivery should be a `success`, and the case should appear on an open
dashboard within a few seconds.
