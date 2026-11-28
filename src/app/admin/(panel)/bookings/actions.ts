"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { cancelBooking, retryPendingRefund } from "@/lib/payments/cancel";
import { issueRefund } from "@/lib/payments/settle";

export async function ownerCancel(formData: FormData) {
  const admin = await requireAdmin();
  const bookingId = z.uuid().parse(formData.get("value"));
  const { db, close } = getDb();
  try {
    const r = await cancelBooking(db, { bookingId, actor: "owner", reason: "Cancelled by salon" }, issueRefund);
    await audit(db, admin.id, "cancel", "booking", bookingId, r);
    if (r.kind === "not_allowed" || r.kind === "not_found") throw new Error("This booking cannot be cancelled.");
  } finally {
    await close();
  }
  revalidatePath("/admin/bookings");
  revalidatePath("/admin");
}

export async function retryRefund(formData: FormData) {
  const admin = await requireAdmin();
  const paymentId = z.uuid().parse(formData.get("value"));
  const { db, close } = getDb();
  try {
    const ok = await retryPendingRefund(db, paymentId, issueRefund);
    await audit(db, admin.id, "retry_refund", "payment", paymentId, { ok });
    if (!ok) throw new Error("The refund did not go through. Please check the Razorpay dashboard and try again.");
  } finally {
    await close();
  }
  revalidatePath("/admin/bookings");
}
