import { asc, desc } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { galleryItems, serviceCategories } from "@/db/schema";
import GalleryManager from "@/components/admin/GalleryManager";
import { addGalleryItem, deleteGalleryItem, updateGalleryItem } from "./actions";

export const dynamic = "force-dynamic";

export default async function GalleryAdminPage() {
  const { db, close } = getDb();
  let cats: (typeof serviceCategories.$inferSelect)[] = [];
  let items: (typeof galleryItems.$inferSelect)[] = [];
  let error = false;
  try {
    cats = await db.select().from(serviceCategories).orderBy(asc(serviceCategories.sortOrder));
    items = await db.select().from(galleryItems).orderBy(asc(galleryItems.sortOrder), desc(galleryItems.id));
  } catch {
    error = true;
  } finally {
    await close();
  }

  return (
    <GalleryManager
      loadError={error}
      cats={cats.map((c) => ({ id: c.id, name: c.name }))}
      items={items.map((g) => ({ id: g.id, url: g.url, alt: g.alt, categoryId: g.categoryId, sortOrder: g.sortOrder, inHero: g.inHero, active: g.active }))}
      addAction={addGalleryItem}
      updateAction={updateGalleryItem}
      deleteAction={deleteGalleryItem}
    />
  );
}
