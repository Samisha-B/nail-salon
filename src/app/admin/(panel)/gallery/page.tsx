import { asc, desc } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { galleryItems, serviceCategories } from "@/db/schema";
import { UploadField } from "@/components/admin/UploadField";
import { addGalleryItem, deleteGalleryItem, updateGalleryItem } from "./actions";

export const dynamic = "force-dynamic";

const input = "mt-1 w-full rounded-lg border border-[#C9A8B8] bg-white px-3 py-2 text-sm";
const btn = "rounded-full bg-[#4A355B] px-5 py-2 text-xs uppercase tracking-widest text-[#FFFCF4]";

export default async function GalleryAdminPage() {
  const { db, close } = getDb();
  let cats: (typeof serviceCategories.$inferSelect)[] = [];
  let items: (typeof galleryItems.$inferSelect)[] = [];
  try {
    cats = await db.select().from(serviceCategories).orderBy(asc(serviceCategories.sortOrder));
    items = await db.select().from(galleryItems).orderBy(asc(galleryItems.sortOrder), desc(galleryItems.id));
  } finally {
    await close();
  }

  const CatSelect = ({ value }: { value?: number | null }) => (
    <select name="categoryId" defaultValue={value ?? ""} className={input}>
      <option value="">No category</option>
      {cats.map((c) => (
        <option key={c.id} value={c.id}>{c.name}</option>
      ))}
    </select>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <h1 className="font-serif text-3xl">Gallery</h1>

      <section className="rounded-2xl bg-[#BFA2DC]/20 p-5">
        <h2 className="mb-3 font-serif text-xl">Add a photo</h2>
        <form action={addGalleryItem} className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <UploadField name="url" bucket="gallery" accept="image/jpeg,image/png,image/webp" label="Photo (JPG, PNG or WebP, up to 5 MB)" />
          </div>
          <label className="text-xs sm:col-span-2">Description (for accessibility and search)<input name="alt" required className={input} /></label>
          <label className="text-xs">Category<CatSelect /></label>
          <label className="text-xs">Order (smaller shows first)<input name="sortOrder" type="number" min="0" defaultValue={0} className={input} /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="inHero" defaultChecked /> Show in home page hero</label>
          <div className="sm:col-span-2"><button className={btn}>Save photo</button></div>
        </form>
      </section>

      <section>
        <h2 className="mb-3 font-serif text-xl">All photos ({items.length})</h2>
        {items.length === 0 && <p className="text-sm opacity-60">No photos yet.</p>}
        <ul className="space-y-2">
          {items.map((g) => (
            <li key={g.id} className="rounded-xl border border-[#C9A8B8]/60 bg-white p-4">
              <details>
                <summary className="flex cursor-pointer items-center gap-3">
                  <img src={g.url} alt={g.alt} className="h-14 w-14 rounded-lg object-cover" />
                  <span className={g.active ? "" : "opacity-50"}>{g.alt}{g.active ? "" : " (hidden)"}</span>
                </summary>
                <form action={updateGalleryItem} className="mt-4 grid gap-3 sm:grid-cols-2">
                  <input type="hidden" name="id" value={g.id} />
                  <label className="text-xs sm:col-span-2">Description<input name="alt" required defaultValue={g.alt} className={input} /></label>
                  <label className="text-xs">Category<CatSelect value={g.categoryId} /></label>
                  <label className="text-xs">Order<input name="sortOrder" type="number" min="0" defaultValue={g.sortOrder} className={input} /></label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="inHero" defaultChecked={g.inHero} /> In hero</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={g.active} /> Visible on site</label>
                  <div className="sm:col-span-2"><button className={btn}>Save changes</button></div>
                </form>
                <form action={deleteGalleryItem} className="mt-3">
                  <input type="hidden" name="id" value={g.id} />
                  <button className="text-xs text-red-800 underline">Delete photo permanently</button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
