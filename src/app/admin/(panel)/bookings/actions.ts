"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { cancelBooking, retryPendingRefund } from "@/lib/payments/cancel";
import { issueRefund } from "@/lib/payments/settle";

// Both actions finish by redirecting back to the list with a short message code, so a failed
// refund shows a friendly notice instead of an error page.
export async function ownerCancel(formData: FormData) {
  const admin = await requireAdmin();
  const bookingId = z.uuid().parse(formData.get("value"));
  let msg = "not_allowed";
  const { db, close } = getDb();
  try {
    const r = await cancelBooking(db, { bookingId, actor: "owner", reason: "Cancelled by salon" }, issueRefund);
    await audit(db, admin.id, "cancel", "booking", bookingId, r);
    if (r.kind === "cancelled") msg = r.refundPaise === 0 ? "cancelled_no_refund" : r.refundOk ? "cancelled" : "cancelled_refund_failed";
    if (r.kind === "already") msg = "already_cancelled";
  } finally {
    await close();
  }
  revalidatePath("/admin/bookings");
  revalidatePath("/admin");
  redirect(`/admin/bookings?msg=${msg}`);
}

export async function retryRefund(formData: FormData) {
  const admin = await requireAdmin();
  const paymentId = z.uuid().parse(formData.get("value"));
  let ok = false;
  const { db, close } = getDb();
  try {
    ok = await retryPendingRefund(db, paymentId, issueRefund);
    await audit(db, admin.id, "retry_refund", "payment", paymentId, { ok });
  } finally {
    await close();
  }
  revalidatePath("/admin/bookings");
  redirect(`/admin/bookings?msg=${ok ? "refund_ok" : "refund_failed"}`);
}
