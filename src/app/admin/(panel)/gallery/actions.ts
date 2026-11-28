"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { pathFromUrl, removeObject } from "@/lib/storage";
import { galleryItems } from "@/db/schema";

const fields = {
  alt: z.string().trim().min(3, "Add a short description (alt text)").max(200),
  categoryId: z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().int().positive().nullable()),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
};

function fail(error: z.ZodError): never {
  throw new Error(error.issues[0]?.message ?? "Invalid input");
}

function refresh() {
  revalidatePath("/admin/gallery");
  revalidatePath("/", "layout");
}

export async function addGalleryItem(formData: FormData) {
  const admin = await requireAdmin();
  const url = String(formData.get("url") ?? "");
  if (!pathFromUrl(url, "gallery")) throw new Error("Upload an image first, then save");
  const parsed = z.object(fields).safeParse(Object.fromEntries(formData));
  if (!parsed.success) fail(parsed.error);
  const values = { ...parsed.data, url, inHero: formData.get("inHero") === "on" };
  const { db, close } = getDb();
  try {
    const [row] = await db.insert(galleryItems).values(values).returning({ id: galleryItems.id });
    await audit(db, admin.id, "create", "gallery_item", row.id, values);
  } finally {
    await close();
  }
  refresh();
}

export async function updateGalleryItem(formData: FormData) {
  const admin = await requireAdmin();
  const parsed = z.object({ id: z.coerce.number().int().positive(), ...fields }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) fail(parsed.error);
  const { id, ...rest } = parsed.data;
  const values = { ...rest, inHero: formData.get("inHero") === "on", active: formData.get("active") === "on" };
  const { db, close } = getDb();
  try {
    await db.update(galleryItems).set(values).where(eq(galleryItems.id, id));
    await audit(db, admin.id, "update", "gallery_item", id, values);
  } finally {
    await close();
  }
  refresh();
}

export async function deleteGalleryItem(formData: FormData) {
  const admin = await requireAdmin();
  const id = z.coerce.number().int().positive().parse(formData.get("id"));
  const { db, close } = getDb();
  let url: string | null = null;
  try {
    const rows = await db.select().from(galleryItems).where(eq(galleryItems.id, id)).limit(1);
    url = rows[0]?.url ?? null;
    await db.delete(galleryItems).where(eq(galleryItems.id, id));
    await audit(db, admin.id, "delete", "gallery_item", id, { url });
  } finally {
    await close();
  }
  try {
    await removeObject(url, "gallery");
  } catch {
    // the row is gone; a stray file is harmless
  }
  refresh();
}
