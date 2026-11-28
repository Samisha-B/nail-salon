import { asc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { requireAdminApi } from "@/lib/admin";
import { bookingItems, bookings, customers, payments } from "@/db/schema";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};
const ist = (d: Date) => d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

export async function GET() {
  const admin = await requireAdminApi();
  if (!admin) return new Response("Unauthorized", { status: 401 });
  const { db, close } = getDb();
  try {
    const rows = await db
      .select({
        id: bookings.id,
        startAt: bookings.startAt,
        endAt: bookings.endAt,
        status: bookings.status,
        source: bookings.source,
        totalPaise: bookings.totalPaise,
        notes: bookings.notes,
        name: customers.name,
        phone: customers.phone,
        email: customers.email,
      })
      .from(bookings)
      .innerJoin(customers, eq(bookings.customerId, customers.id))
      .orderBy(asc(bookings.startAt));
    const ids = rows.map((r) => r.id);
    const items = ids.length ? await db.select({ bookingId: bookingItems.bookingId, name: bookingItems.nameSnapshot }).from(bookingItems).where(inArray(bookingItems.bookingId, ids)) : [];
    const pays = ids.length ? await db.select().from(payments).where(inArray(payments.bookingId, ids)) : [];
    const head = ["Start (IST)", "End (IST)", "Status", "Source", "Name", "Phone", "Email", "Services", "Total (INR)", "Deposit paid (INR)", "Refunded (INR)", "Notes"];
    const lines = rows.map((b) => {
      const bp = pays.filter((p) => p.bookingId === b.id && ["paid", "refund_pending", "refunded"].includes(p.status));
      const paid = bp.reduce((s, p) => s + p.amountPaise, 0) / 100;
      const refunded = bp.reduce((s, p) => s + p.refundedPaise, 0) / 100;
      const names = items.filter((i) => i.bookingId === b.id).map((i) => i.name).join("; ");
      return [ist(b.startAt), ist(b.endAt), b.status, b.source, b.name, b.phone, b.email, names, b.totalPaise / 100, paid, refunded, b.notes].map(cell).join(",");
    });
    const csv = [head.map(cell).join(","), ...lines].join("\r\n");
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="bookings-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  } finally {
    await close();
  }
}
