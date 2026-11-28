# Payments runbook

How online deposits, cancellations and refunds work, and what to do when something looks wrong.

## How it works

1. A client picks services and a time, then presses **Hold my time**. The time is held for 10 minutes.
2. **Pay deposit** creates a Razorpay order. The amount comes from the database, never from the browser. The hold is extended to 10 minutes from that moment.
3. After paying, the browser calls `/api/payments/verify`. The server checks Razorpay's signature against its own stored order, asks Razorpay for the real payment, and only confirms the booking if the payment is captured, on the same order and for the same amount.
4. The Razorpay webhook (`/api/webhooks/razorpay`) does the same confirmation as a backup. Confirming twice is harmless.
5. If a payment arrives after the hold lapsed and the time was taken, the deposit is refunded in full automatically.
6. A client cancels from their private link (`/booking/<token>`). Refund: client rule from admin Settings (default 50%). Owner cancellation in admin Bookings: owner rule (default 100%).

## Secrets and settings

Secrets live in `.env` for local work and as Worker secrets for the live site (`npx wrangler secret put NAME`). Never put them in the repo or in chat.

| Name | What it is |
| --- | --- |
| `DATABASE_URL` | Supabase transaction pooler URL |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay API keys. `rzp_test_` for testing, `rzp_live_` for real money |
| `RAZORPAY_WEBHOOK_SECRET` | The secret you choose when creating the Razorpay webhook |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile. Use real keys on the live site, not the test keys |
| `ONLINE_BOOKING_ENABLED` | `true` turns online booking and payment on. Anything else keeps the site on WhatsApp-only |
| `TELEGRAM_BOT_TOKEN` | Optional. Bot token from @BotFather, for owner alerts |
| `RESEND_API_KEY`, `ALERT_FROM_EMAIL` | Optional. Resend key for email alerts. Without a verified domain Resend only sends from its test address to your own Resend account email |

In admin Settings: **Telegram chat id**, **owner email**, deposit percent, and the client and owner refund percentages.

## Owner alerts

You are told about: a new confirmed booking, a client cancellation (and whether the refund was sent), a payment for a lost time, and a payment amount mismatch. Alerts are best effort: if Telegram or email is down, bookings still work.

To set up Telegram: create a bot with @BotFather, send your bot a message, open `https://api.telegram.org/bot<TOKEN>/getUpdates` in a browser and copy `chat.id`. Put the token in `.env` and the id in admin Settings. Then run `npm run test:alert`.

## Before going live

1. Complete Razorpay KYC with the salon owner's own PAN and bank account.
2. Create live API keys and put them in as Worker secrets.
3. In Razorpay, Settings, Webhooks: add `https://YOUR-DOMAIN/api/webhooks/razorpay`, choose a secret, and tick `payment.captured`, `order.paid`, `refund.processed`, `refund.failed`. Save the same secret as `RAZORPAY_WEBHOOK_SECRET`.
4. Make sure payment capture is automatic in Razorpay (uncaptured payments are refunded by Razorpay after about 3 days).
5. Put real Turnstile keys in place.
6. Do one live payment of the smallest deposit, check the booking and the alert, then cancel it and check the refund.
7. Set `ONLINE_BOOKING_ENABLED=true`.

## When something looks wrong

- **Admin, Bookings, "Needs attention"** lists refunds that did not go through and payments that need a look. Press **Retry refund**. A retry first asks Razorpay whether the payment was already refunded, so it cannot refund twice.
- **Amount mismatch**: the booking was not confirmed. Look at the payment in the Razorpay dashboard and refund it there if needed.
- **Client says they paid but see no confirmation**: open the booking in admin, then look for the payment in the Razorpay dashboard. The webhook normally confirms it within a minute.
- **A refund by hand** in the Razorpay dashboard is always possible. Tell the client it can take several working days to reach their account.
- Ask Razorpay support whether processing fees are returned on refunds, so you know the real cost of a 100% refund.

## Tests

- `npm test`: signatures, refund maths, webhook parsing, cancellation rules, alert messages.
- `npm run test:hold`: two people cannot book the same time (real database).
- `npm run test:pay`: payment confirmation rules (real database, no Razorpay).
- `npm run test:cancel`: cancellation and refund rules (real database, fake Razorpay).
- `npm run test:alert`: sends one real test alert.
