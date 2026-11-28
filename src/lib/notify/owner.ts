import { eq } from "drizzle-orm";
import type { getDb } from "@/lib/db";
import { bookingItems, bookings, customers } from "@/db/schema";
import { readEnv } from "@/lib/env";
import { getAllSettings } from "@/lib/settings";
import { buildAlert, type AlertKind } from "@/lib/notify/message";
import { sendAlert } from "@/lib/notify/send";
import { notifyClient } from "@/lib/notify/client";

type Db = ReturnType<typeof getDb>["db"];

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

// Tells the owner about a booking event. Settings (chat id, owner email) come from admin Settings;
// secrets (bot token, Resend key) come from the environment. Never throws.
// The client is emailed at the same moments (booking confirmed, client cancelled).
export async function notifyOwner(
  db: Db,
  kind: AlertKind,
  bookingId: string,
  extra: { refundPaise?: number; refundOk?: boolean } = {},
): Promise<void> {
  try {
    const [row] = await db
      .select({
        startAt: bookings.startAt,
        totalPaise: bookings.totalPaise,
        depositPaise: bookings.depositPaise,
        name: customers.name,
        phone: customers.phone,
      })
      .from(bookings)
      .innerJoin(customers, eq(bookings.customerId, customers.id))
      .where(eq(bookings.id, bookingId))
      .limit(1);
    if (!row) return;
    const items = await db.select({ name: bookingItems.nameSnapshot }).from(bookingItems).where(eq(bookingItems.bookingId, bookingId));

    const s = await getAllSettings(db);
    const n = (s.notifications && typeof s.notifications === "object" ? s.notifications : {}) as Record<string, unknown>;
    const result = await sendAlert(
      {
        telegramToken: readEnv("TELEGRAM_BOT_TOKEN"),
        telegramChatId: str(n.telegramChatId),
        resendKey: readEnv("RESEND_API_KEY"),
        ownerEmail: str(n.ownerEmail),
        fromEmail: readEnv("ALERT_FROM_EMAIL"),
      },
      buildAlert(kind, { ...row, services: items.map((i) => i.name).join(", "), ...extra }),
    );
    if (result.telegram === "failed" || result.email === "failed") console.error("owner alert not delivered", result);
  } catch (e) {
    console.error("owner alert error", e);
  }

  if (kind === "booking_confirmed") await notifyClient(db, "confirmed", bookingId);
  if (kind === "client_cancelled") await notifyClient(db, "cancelled", bookingId, extra);
}
