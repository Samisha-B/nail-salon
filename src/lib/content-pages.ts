import { cache } from "react";
import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";
import { galleryItems, serviceCategories } from "@/db/schema";
import { getContactData } from "@/lib/content";

type Db = ReturnType<typeof getDb>["db"];

async function withDb<T>(fn: (db: Db) => Promise<T>): Promise<T> {
  const { db, close } = getDb();
  try {
    return await fn(db);
  } finally {
    await close();
  }
}

export const getInfo = cache(() => getContactData());

export const getGalleryData = () =>
  withDb(async (db) => {
    const items = await db
      .select({
        id: galleryItems.id,
        url: galleryItems.url,
        alt: galleryItems.alt,
        categoryName: serviceCategories.name,
        categorySlug: serviceCategories.slug,
      })
      .from(galleryItems)
      .leftJoin(serviceCategories, eq(galleryItems.categoryId, serviceCategories.id))
      .where(eq(galleryItems.active, true))
      .orderBy(asc(galleryItems.sortOrder), desc(galleryItems.id));
    const seen = new Map<string, string>();
    for (const r of items) if (r.categorySlug && r.categoryName) seen.set(r.categorySlug, r.categoryName);
    return { items, cats: Array.from(seen, ([slug, name]) => ({ slug, name })) };
  });

const num = (v: unknown, d: number) => (typeof v === "number" ? v : d);

export const getPolicyData = () =>
  withDb(async (db) => {
    const s = await getAllSettings(db);
    const r = (s.refund_rules && typeof s.refund_rules === "object" ? s.refund_rules : {}) as Record<string, unknown>;
    return {
      depositPercent: num(s.deposit_percent, 30),
      clientPercent: num(r.clientPercent, 50),
      ownerPercent: num(r.ownerPercent, 100),
      policy: typeof s.cancellation_policy === "string" ? s.cancellation_policy.trim() : "",
    };
  });
