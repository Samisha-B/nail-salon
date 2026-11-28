# nail-salon

Premium nail salon booking website (Next.js + Supabase Postgres + Drizzle + Razorpay on Cloudflare Workers).

## Phase 0: database + Cloudflare compatibility check

Prisma 7 failed on Workers (WASM CompileError), so this project uses Drizzle ORM.

1. Node 22+, then `npm install`.
2. `.env` needs `DATABASE_URL` (transaction pooler, port 6543) and `DIRECT_URL` (session pooler, port 5432). Use a letters-and-numbers password.
3. `npm run db:generate` then `npm run db:migrate` (creates `connectivity_check`).
4. `npm run dev`, open `/api/health`.
5. Put only `DATABASE_URL=...` in `.dev.vars`, run `npm run preview`, test GET and POST on http://127.0.0.1:8787/api/health.
6. `npx wrangler login`, `npx wrangler secret put DATABASE_URL`, `npm run deploy`, and test GET and POST on the deployed URL.
