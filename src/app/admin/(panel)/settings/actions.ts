"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { setSetting } from "@/lib/settings";
import { blockedDates, businessHours, seoPages } from "@/db/schema";

const txt = (max: number) => z.string().trim().max(max);
const emailOrEmpty = z.union([z.literal(""), z.string().trim().email()]);
const urlOrEmpty = z.union([z.literal(""), z.string().trim().url()]);
const phone = z.string().trim().max(20).regex(/^[+\d\s-]*$/, "Phone can only have digits, spaces, + and -");
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM time");
const pct = z.coerce.number().min(0).max(100);

function fail(error: z.ZodError): never {
  throw new Error(error.issues[0]?.message ?? "Invalid input");
}

export async function saveContact(formData: FormData) {
  const admin = await requireAdmin();
  const parsed = z
    .object({
      phone,
      whatsapp: phone,
      email: emailOrEmpty,
      addressLine: txt(200),
      city: txt(80),
      mapUrl: urlOrEmpty,
      instagram: txt(100),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) fail(parsed.error);
  const { db, close } = getDb();
  try {
    await setSetting(db, "contact", parsed.data);
    await audit(db, admin.id, "update", "settings", "contact", parsed.data);
  } finally {
    await close();
  }
  revalidatePath("/admin/settings");
  revalidatePath("/", "layout");
}

export async function saveBookingSettings(formData: FormData) {
  const admin = await requireAdmin();
  const parsed = z
    .object({
      depositPercent: pct,
      clientRefundPercent: pct,
      ownerRefundPercent: pct,
      policy: txt(2000),
      ownerEmail: emailOrEmpty,
      telegramChatId: txt(40),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) fail(parsed.error);
  const d = parsed.data;
  const { db, close } = getDb();
  try {
    await setSetting(db, "deposit_percent", Math.round(d.depositPercent));
    await setSetting(db, "refund_rules", {
      clientPercent: Math.round(d.clientRefundPercent),
      ownerPercent: Math.round(d.ownerRefundPercent),
    });
    await setSetting(db, "cancellation_policy", d.policy);
    await setSetting(db, "notifications", { ownerEmail: d.ownerEmail, telegramChatId: d.telegramChatId });
    await audit(db, admin.id, "update", "settings", "booking", d);
  } finally {
    await close();
  }
  revalidatePath("/admin/settings");
}

export async function saveHours(formData: FormData) {
  const admin = await requireAdmin();
  const rows: { weekday: number; openTime: string | null; closeTime: string | null; closed: boolean }[] = [];
  for (let d = 0; d < 7; d++) {
    const closed = formData.get(`closed_${d}`) === "on";
    if (closed) {
      rows.push({ weekday: d, openTime: null, closeTime: null, closed: true });
      continue;
    }
    const open = hhmm.safeParse(formData.get(`open_${d}`));
    const close = hhmm.safeParse(formData.get(`close_${d}`));
    if (!open.success || !close.success) throw new Error("Enter opening and closing times as HH:MM");
    if (close.data <= open.data) throw new Error("Closing time must be after opening time");
    rows.push({ weekday: d, openTime: open.data, closeTime: close.data, closed: false });
  }
  const { db, close } = getDb();
  try {
    for (const r of rows) {
      await db
        .insert(businessHours)
        .values(r)
        .onConflictDoUpdate({
          target: businessHours.weekday,
          set: { openTime: r.openTime, closeTime: r.closeTime, closed: r.closed },
        });
    }
    await audit(db, admin.id, "update", "business_hours", undefined, rows);
  } finally {
    await close();
  }
  revalidatePath("/admin/settings");
}

export async function addBlockedDate(formData: FormData) {
  const admin = await requireAdmin();
  const parsed = z
    .object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
      startTime: z.union([z.literal(""), hhmm]),
      endTime: z.union([z.literal(""), hhmm]),
      reason: txt(200),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) fail(parsed.error);
  const d = parsed.data;
  if ((d.startTime === "") !== (d.endTime === "")) throw new Error("Give both start and end time, or neither for the whole day");
  if (d.startTime && d.endTime <= d.startTime) throw new Error("End time must be after start time");
  const { db, close } = getDb();
  try {
    const [row] = await db
      .insert(blockedDates)
      .values({ date: d.date, startTime: d.startTime || null, endTime: d.endTime || null, reason: d.reason || null })
      .returning({ id: blockedDates.id });
    await audit(db, admin.id, "create", "blocked_date", row.id, d);
  } finally {
    await close();
  }
  revalidatePath("/admin/settings");
}

export async function deleteBlockedDate(formData: FormData) {
  const admin = await requireAdmin();
  const id = z.coerce.number().int().positive().parse(formData.get("id"));
  const { db, close } = getDb();
  try {
    await db.delete(blockedDates).where(eq(blockedDates.id, id));
    await audit(db, admin.id, "delete", "blocked_date", id);
  } finally {
    await close();
  }
  revalidatePath("/admin/settings");
}

export const seoPaths = ["/", "/services", "/contact"] as const;

export async function saveSeo(formData: FormData) {
  const admin = await requireAdmin();
  const entries = seoPaths.map((path, i) => {
    const parsed = z
      .object({ title: txt(70), description: txt(200) })
      .safeParse({ title: formData.get(`title_${i}`), description: formData.get(`description_${i}`) });
    if (!parsed.success) fail(parsed.error);
    return { path, title: parsed.data.title || null, description: parsed.data.description || null };
  });
  const { db, close } = getDb();
  try {
    for (const e of entries) {
      await db
        .insert(seoPages)
        .values(e)
        .onConflictDoUpdate({ target: seoPages.path, set: { title: e.title, description: e.description } });
    }
    await audit(db, admin.id, "update", "seo_pages", undefined, entries);
  } finally {
    await close();
  }
  revalidatePath("/admin/settings");
}
