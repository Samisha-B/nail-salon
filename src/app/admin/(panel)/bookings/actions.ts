"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { cancelBooking, retryPendingRefund } from "@/lib/payments/cancel";
import { issueRefund } from "@/lib/payments/settle";
import { BookingError } from "@/lib/booking/load";
import { SlotTakenError } from "@/lib/booking/hold";
import { createManualBooking, rescheduleBooking, setBookingStatus } from "@/lib/booking/admin-ops";
import { notifyClient } from "@/lib/notify/client";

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
    if (r.kind === "cancelled") {
      msg = r.refundPaise === 0 ? "cancelled_no_refund" : r.refundOk ? "cancelled" : "cancelled_refund_failed";
      await notifyClient(db, "cancelled_by_salon", bookingId, { refundPaise: r.refundPaise, refundOk: r.refundOk });
    }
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

async function markStatus(formData: FormData, status: "completed" | "no_show") {
  const admin = await requireAdmin();
  const bookingId = z.uuid().parse(formData.get("value"));
  let msg = status === "completed" ? "completed" : "no_show";
  const { db, close } = getDb();
  try {
    const r = await setBookingStatus(db, bookingId, status);
    await audit(db, admin.id, `status_${status}`, "booking", bookingId, r);
  } catch (e) {
    if (!(e instanceof BookingError)) throw e;
    msg = "not_allowed_status";
  } finally {
    await close();
  }
  revalidatePath("/admin/bookings");
  revalidatePath("/admin");
  redirect(`/admin/bookings?msg=${msg}`);
}

export async function markCompleted(formData: FormData) {
  return markStatus(formData, "completed");
}

export async function markNoShow(formData: FormData) {
  return markStatus(formData, "no_show");
}

// The datetime-local input has no timezone; the salon works in IST.
const localTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
const toIst = (v: string) => `${v}:00+05:30`;

export async function reschedule(formData: FormData) {
  const admin = await requireAdmin();
  const bookingId = z.uuid().parse(formData.get("id"));
  const when = localTime.safeParse(formData.get("when"));
  let msg = "reschedule_bad";
  if (when.success) {
    const { db, close } = getDb();
    try {
      const r = await rescheduleBooking(db, bookingId, toIst(when.data));
      await audit(db, admin.id, "reschedule", "booking", bookingId, r);
      msg = "rescheduled";
      await notifyClient(db, "rescheduled", bookingId);
    } catch (e) {
      if (e instanceof SlotTakenError) msg = "slot_taken";
      else if (!(e instanceof BookingError)) throw e;
    } finally {
      await close();
    }
  }
  revalidatePath("/admin/bookings");
  revalidatePath("/admin");
  redirect(`/admin/bookings?msg=${msg}`);
}

export async function createManual(formData: FormData) {
  const admin = await requireAdmin();
  const when = localTime.safeParse(formData.get("when"));
  const serviceIds = formData.getAll("service").map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0);
  let msg = "manual_bad";
  if (when.success) {
    const { db, close } = getDb();
    try {
      const r = await createManualBooking(db, {
        name: String(formData.get("name") ?? ""),
        phone: String(formData.get("phone") ?? ""),
        serviceIds,
        startAt: toIst(when.data),
        notes: String(formData.get("notes") ?? ""),
      });
      await audit(db, admin.id, "manual_booking", "booking", r.bookingId);
      msg = "manual_ok";
    } catch (e) {
      if (e instanceof SlotTakenError) msg = "slot_taken";
      else if (!(e instanceof BookingError)) throw e;
    } finally {
      await close();
    }
  }
  revalidatePath("/admin/bookings");
  revalidatePath("/admin");
  redirect(`/admin/bookings?msg=${msg}`);
}
