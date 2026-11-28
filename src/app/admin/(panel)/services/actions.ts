"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { addOns, serviceCategories, services } from "@/db/schema";

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const paise = (rupees: number) => Math.round(rupees * 100);
const optId = z.preprocess(
  (v) => (v === "" || v == null ? undefined : v),
  z.coerce.number().int().positive().optional(),
);

const serviceSchema = z.object({
  id: optId,
  categoryId: z.coerce.number().int().positive(),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional(),
  priceRupees: z.coerce.number().min(0).max(100000),
  durationMin: z.coerce.number().int().min(5).max(600),
  bufferMin: z.coerce.number().int().min(0).max(120),
  depositType: z.enum(["percent", "fixed"]),
  depositValue: z.coerce.number().min(0).max(100000),
});

const addOnSchema = z.object({
  id: optId,
  name: z.string().trim().min(2).max(120),
  priceRupees: z.coerce.number().min(0).max(100000),
  durationMin: z.coerce.number().int().min(0).max(300),
});

function fail(error: z.ZodError): never {
  throw new Error(error.issues[0]?.message ?? "Invalid input");
}

export async function saveService(formData: FormData) {
  const admin = await requireAdmin();
  const parsed = serviceSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) fail(parsed.error);
  const d = parsed.data;
  if (d.depositType === "percent" && d.depositValue > 100) throw new Error("Deposit percent must be 0 to 100");

  const values = {
    categoryId: d.categoryId,
    name: d.name,
    description: d.description || null,
    durationMin: d.durationMin,
    bufferMin: d.bufferMin,
    pricePaise: paise(d.priceRupees),
    depositType: d.depositType,
    depositValue: d.depositType === "fixed" ? paise(d.depositValue) : Math.round(d.depositValue),
    active: formData.get("active") === "on",
  };

  const { db, close } = getDb();
  try {
    if (d.id) {
      await db.update(services).set(values).where(eq(services.id, d.id));
      await audit(db, admin.id, "update", "service", d.id, values);
    } else {
      let slug = slugify(d.name) || "service";
      const clash = await db.select({ id: services.id }).from(services).where(eq(services.slug, slug)).limit(1);
      if (clash.length) slug = `${slug}-${Date.now().toString(36)}`;
      const [row] = await db.insert(services).values({ ...values, slug }).returning({ id: services.id });
      await audit(db, admin.id, "create", "service", row.id, values);
    }
  } finally {
    await close();
  }
  revalidatePath("/admin/services");
  revalidatePath("/services");
}

export async function saveAddOn(formData: FormData) {
  const admin = await requireAdmin();
  const parsed = addOnSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) fail(parsed.error);
  const d = parsed.data;
  const values = {
    name: d.name,
    pricePaise: paise(d.priceRupees),
    durationMin: d.durationMin,
    active: formData.get("active") === "on",
  };

  const { db, close } = getDb();
  try {
    if (d.id) {
      await db.update(addOns).set(values).where(eq(addOns.id, d.id));
      await audit(db, admin.id, "update", "add_on", d.id, values);
    } else {
      const [row] = await db.insert(addOns).values(values).returning({ id: addOns.id });
      await audit(db, admin.id, "create", "add_on", row.id, values);
    }
  } finally {
    await close();
  }
  revalidatePath("/admin/services");
}

export async function addCategory(formData: FormData) {
  const admin = await requireAdmin();
  const parsed = z.object({ name: z.string().trim().min(2).max(80) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) fail(parsed.error);
  const { db, close } = getDb();
  try {
    let slug = slugify(parsed.data.name) || "category";
    const clash = await db.select({ id: serviceCategories.id }).from(serviceCategories).where(eq(serviceCategories.slug, slug)).limit(1);
    if (clash.length) slug = `${slug}-${Date.now().toString(36)}`;
    const [row] = await db
      .insert(serviceCategories)
      .values({ name: parsed.data.name, slug, sortOrder: 100 })
      .returning({ id: serviceCategories.id });
    await audit(db, admin.id, "create", "service_category", row.id, { name: parsed.data.name });
  } finally {
    await close();
  }
  revalidatePath("/admin/services");
}
