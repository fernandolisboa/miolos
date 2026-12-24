# ADR-0170 — Native push is two more transports under one dispatcher

**Status:** Accepted — 2026-12-24 (issue #480)
**Depends on:** [ADR-0163](./0163-the-reminder-tick-is-a-vercel-cron-and-a-missed-hour-is-caught-up.md), [ADR-0166](./0166-two-carriers-for-one-session.md)
**Amends:** [ADR-0083](./0083-the-email-hedge-is-a-second-arm-of-the-one-tick.md) decision 2 (native may be off on its own); [ADR-0064](./0064-streak-at-risk-is-a-derived-decision.md) decisions 4 and 10 and [ADR-0163](./0163-the-reminder-tick-is-a-vercel-cron-and-a-missed-hour-is-caught-up.md) decision 4 (removal needs no keys, "dead" is a rule per transport); [ADR-0068](./0068-the-dispatchers-operating-decisions.md) decisions 1 and 4 (the ceiling covers a second table; a native key that is set but does not open answers 500 after the tick ran); [ADR-0069](./0069-telemetry-is-five-server-anchored-events-over-a-hand-rolled-capture.md) decisions 2, 4 and 6 (`notification_opt_in` also fires for a phone, and its separate pre-read is gone)
**Amended by:** [ADR-0182](./0182-a-merge-drops-the-requesters-reminder-devices.md) (#503) — decision 7: the merges that run today delete the loser's tokens instead of moving them

## Context

The apps need the streak reminder through APNs and FCM, beside the site's Web Push. It is still one reminder per player and day. The keys will not exist until the apps are close to launch, so the code ships before them.

## Decision

1. **One loop, one claim.** The push arm lists a player's endpoints, `push_subscriptions` and `native_push_tokens` alike, under one `push` row in `notification_sends`. Email takes over only when every endpoint that is on is dead.
2. **Missing means dormant, broken means red.** A platform without its variables is off: registering answers 503, the tick ignores its tokens, and they do not hold back the email. A platform whose variables are set but whose credential does not open is off for that tick too, but the route answers 500 after the tick has run, so the backup workflow goes red. VAPID and Resend are still required (503).
3. **Each transport says what dead is.** `SendResult` is `sent`, `gone` or `failed`. Gone: Web Push 404 and 410; APNs 410 `Unregistered` or `ExpiredToken`; FCM 404 with `UNREGISTERED`. An answer we cannot read is `failed`. Everything kept can be our own mistake (host, topic, project, payload), and pruning on it would delete every phone at once.
4. **No SDK.** APNs takes HTTP/2 only, so it uses `node:http2`, one session and one JWT per tick. FCM uses `fetch` and one access token per tick. Neither lives at module level.
5. **3 s per send, on all three transports, and no retry.** A timed-out push may have been accepted. Web Push is encrypted by `web-push` and posted with `fetch`: the library's own `timeout` is a socket idle timeout, which an endpoint that trickles bytes never trips.
6. **Production APNs only.** `api.push.apple.com` is a constant. A development build's token fails with `BadDeviceToken` in the log; test with TestFlight or App Store builds.
7. **`/push/native-tokens`** has `POST` and `DELETE`, no `OPTIONS` and no CORS grant. A token follows the account that last registered it. Removal works with no keys: turning the reminder off must always work. Registering is the consent and `created_at` its evidence, deleting the row withdraws it, and a merge moves tokens with `created_at` kept (ADR-0064 decision 2).

## Rejected

- **Expo's push service:** a third party would see every token and every send.
- **An SDK (`firebase-admin`, an APNs client):** two requests and two signatures do not justify the dependency.
- **A `notification_sends` channel per platform:** the primary key would allow one reminder per channel.
- **Pruning on a 400:** see decision 3.
- **Native keys in the 503 gate:** the site's reminders would stop until the apps launch.
- **A sandbox switch:** a column and a second host that only a development build would use.

## Consequences

- A player whose only endpoint is a token that always fails (`BadDeviceToken`, `DeviceTokenNotForTopic`, `SENDER_ID_MISMATCH`) gets neither push nor email until that row goes.
- If Apple or Google hangs, about 20 claimed players lose the day at each tick, and the players after them and the whole email arm wait until it recovers. There is no circuit breaker at today's size.
- An APNs key revoked later still opens: every send counts as `failed` and is lost for the day, and only the log shows it. A revoked Google account turns the route red.
- An account registers up to 10 subscriptions and 10 tokens. A merge can leave more, so a tick sends to the newest 10 of each, counting only platforms that are on: at most 20 per player.
- An `FCM_SERVICE_ACCOUNT` that is not a valid service account makes registering an Android phone answer 500, not 503. A partly set APNs trio counts as missing.
- FCM's `token` field is deprecated in favour of installation ids and still works; #493 checks which one the app gets.
- **#492 owes the Privacidade text** (the token, and Apple and Google as processors), live before any native key is set in production: from then on tokens are stored.
