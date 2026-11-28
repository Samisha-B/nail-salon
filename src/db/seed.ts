import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as s from "./schema";

const pool = new Pool({ connectionString: process.env.DIRECT_URL });
const db = drizzle(pool);

const cats = ["Extensions","Gel polish","BIAB","Russian manicure","Acrylic","Soft gel",
  "Nail art","Refills","Removal","Manicure","Pedicure","Repair"];
const slug = (x: string) => x.toLowerCase().replace(/\s+/g, "-");

async function main() {
  await db.insert(s.serviceCategories)
    .values(cats.map((name, i) => ({ name, slug: slug(name), sortOrder: i })))
    .onConflictDoNothing();

  const hours = [0,1,2,3,4,5,6].map((weekday) => ({
    weekday, openTime: "10:00", closeTime: "19:00", closed: weekday === 0,
  }));
  await db.insert(s.businessHours).values(hours).onConflictDoNothing();

  await db.insert(s.siteSettings).values([
    { key: "deposit_percent", value: 30 },
    { key: "hold_minutes", value: 10 },
    { key: "notifications", value: { ownerEmail: "", telegramChatId: "" } },
    { key: "cancellation_policy", value: "Set this in the admin dashboard." },
  ]).onConflictDoNothing();

  console.log("Seed done");
  await pool.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
