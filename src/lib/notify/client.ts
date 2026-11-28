import { eq } from "drizzle-orm";
import type { getDb } from "@/lib/db";
import { bookingItems, bookings, customers } from "@/db/schema";
import { readEnv } from "@/lib/env";
import { buildClientEmail, buildIcs, type ClientEmailKind } from "@/lib/notify/client-email";
import { sendEmail, toBase64 } from "@/lib/notify/email";

type Db = ReturnType<typeof getDb>["db"];

// Emails the client about their booking. Skips quietly when the client gave no email.
// Never throws: a failed email must never break a booking or a refund.
export async function notifyClient(
  db: Db,
  kind: ClientEmailKind,
  bookingId: string,
  extra: { refundPaise?: number; refundOk?: boolean } = {},
): Promise<void> {
  try {
    const [row] = await db
      .select({
        startAt: bookings.startAt,
        endAt: bookings.endAt,
        totalPaise: bookings.totalPaise,
        depositPaise: bookings.depositPaise,
        manageToken: bookings.manageToken,
        name: customers.name,
        email: customers.email,
      })
      .from(bookings)
      .innerJoin(customers, eq(bookings.customerId, customers.id))
      .where(eq(bookings.id, bookingId))
      .limit(1);
    if (!row || !row.email) return;
    const items = await db.select({ name: bookingItems.nameSnapshot }).from(bookingItems).where(eq(bookingItems.bookingId, bookingId));

    const site = readEnv("SITE_URL")?.replace(/\/$/, "");
    const info = {
      bookingId,
      name: row.name,
      startAt: row.startAt,
      endAt: row.endAt,
      services: items.map((i) => i.name).join(", "),
      totalPaise: row.totalPaise,
      depositPaise: row.depositPaise,
      refundPaise: extra.refundPaise,
      refundOk: extra.refundOk,
      manageUrl: site && row.manageToken ? `${site}/booking/${row.manageToken}` : undefined,
    };
    const mail = buildClientEmail(kind, info);
    const ics = kind === "confirmed" || kind === "rescheduled" ? buildIcs(kind, info) : undefined;
    await sendEmail(
      { resendKey: readEnv("RESEND_API_KEY"), fromEmail: readEnv("ALERT_FROM_EMAIL") },
      { to: row.email, ...mail, attachments: ics ? [{ filename: "booking.ics", content: toBase64(ics) }] : undefined },
    );
  } catch (e) {
    console.error("client email error", e);
  }
}
