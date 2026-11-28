// Run with: npm run test:alert
// Sends one real test alert using your .env secrets and the chat id / owner email saved in admin Settings.
import "dotenv/config";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "../src/db/schema";
import { sendAlert } from "../src/lib/notify/send";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("DATABASE_URL is not set in .env");
  process.exit(1);
}

const pool = new Pool({ connectionString: url, max: 1 });
const db = drizzle(pool, { schema });
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

async function main() {
  const rows = await db.select().from(schema.siteSettings);
  const s = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const n = (s.notifications && typeof s.notifications === "object" ? s.notifications : {}) as Record<string, unknown>;
  const cfg = {
    telegramToken: process.env.TELEGRAM_BOT_TOKEN || undefined,
    telegramChatId: str(n.telegramChatId),
    resendKey: process.env.RESEND_API_KEY || undefined,
    ownerEmail: str(n.ownerEmail),
    fromEmail: process.env.ALERT_FROM_EMAIL || undefined,
  };
  console.log("Telegram set up:", Boolean(cfg.telegramToken && cfg.telegramChatId), "| Email set up:", Boolean(cfg.resendKey && cfg.ownerEmail));
  const r = await sendAlert(cfg, { subject: "Test alert from Jia's Nailroom", text: "If you can read this, owner alerts are working." });
  console.log("Telegram:", r.telegram, "| Email:", r.email);
  if (r.telegram === "skipped" && r.email === "skipped") console.log("Nothing is set up. Add TELEGRAM_BOT_TOKEN or RESEND_API_KEY to .env, and the chat id or owner email in admin Settings.");
  return r.telegram === "failed" || r.email === "failed" || (r.telegram === "skipped" && r.email === "skipped") ? 1 : 0;
}

main()
  .then(async (code) => {
    await pool.end();
    process.exit(code);
  })
  .catch(async (e) => {
    console.log("ERROR", e);
    await pool.end();
    process.exit(1);
  });
