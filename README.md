# nail-salon

Premium nail salon booking website (Next.js + Supabase + Prisma + Razorpay on Cloudflare Workers).

## Phase 0: Prisma + Cloudflare compatibility check

Do not build the full app until every check below passes.

1. `npm install`
2. Copy `.env.example` to `.env` and fill both URLs (Supabase > Connect > pooler strings).
3. `npx prisma migrate dev --name init` (creates the `ConnectivityCheck` table).
4. `npm run dev`, then open `/api/health`.
5. Copy `.dev.vars.example` to `.dev.vars`, run `npm run preview`, open `/api/health` (this uses the real Workers runtime).
6. Add the secret and deploy: `npx wrangler secret put DATABASE_URL`, then `npm run deploy`.
7. On the deployed URL: GET `/api/health` (read), `curl -X POST <url>/api/health` (write), and repeat a few times to check pooling.
8. Break `DATABASE_URL` on purpose once and confirm you get a clean `{ok:false}` 500 response.

If it fails, send me the exact error and I will switch to Drizzle or the Supabase client (same Postgres schema).
