import { asc, desc } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { galleryItems, serviceCategories } from "@/db/schema";
import { UploadField } from "@/components/admin/UploadField";
import ActionForm, { SubmitButton } from "@/components/admin/ActionForm";
import { addGalleryItem, deleteGalleryItem, updateGalleryItem } from "./actions";

export const dynamic = "force-dynamic";

const input = "mt-1 w-full rounded-lg border border-[#C9A8B8] bg-white px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#4A355B]";
const danger = "text-xs text-red-800 underline disabled:opacity-50";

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

  const CatSelect = ({ value }: { value?: number | null }) => (
    <select name="categoryId" defaultValue={value ?? ""} className={input}>
      <option value="">No category</option>
      {cats.map((c) => (
        <option key={c.id} value={c.id}>{c.name}</option>
      ))}
    </select>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <div>
        <h1 className="font-serif text-3xl">Gallery</h1>
        <p className="text-sm opacity-70">Photos shown on the Gallery page and in the home page scene. Changes appear on the website straight away.</p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          Could not load the gallery right now. Check your connection and refresh the page.
        </div>
      )}

      <section className="rounded-2xl bg-[#BFA2DC]/20 p-5">
        <h2 className="mb-3 font-serif text-xl">Add a photo</h2>
        <ActionForm action={addGalleryItem} className="grid gap-3 sm:grid-cols-2" successText="Photo saved." resetOnSuccess>
          <div className="sm:col-span-2">
            <UploadField name="url" bucket="gallery" required accept="image/jpeg,image/png,image/webp" label="Photo (JPG, PNG or WebP, up to 5 MB)" />
          </div>
          <label className="text-xs sm:col-span-2">
            Description (at least 3 characters, for accessibility and search)
            <input name="alt" required minLength={3} maxLength={200} placeholder="For example, Pink chrome almond set" className={input} />
          </label>
          <label className="text-xs">Category<CatSelect /></label>
          <label className="text-xs">Order (smaller shows first)<input name="sortOrder" type="number" min="0" defaultValue={0} className={input} /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="inHero" defaultChecked /> Show in home page scene</label>
          <div className="sm:col-span-2"><SubmitButton pendingText="Saving photo...">Save photo</SubmitButton></div>
        </ActionForm>
      </section>

      <section>
        <h2 className="mb-3 font-serif text-xl">All photos ({items.length})</h2>
        {items.length === 0 && !error && <p className="rounded-xl border border-dashed border-[#C9A8B8] p-5 text-sm opacity-70">No photos yet. Add your first one above.</p>}
        <ul className="space-y-2">
          {items.map((g) => (
            <li key={g.id} className="rounded-xl border border-[#C9A8B8]/60 bg-white p-4">
              <details>
                <summary className="flex cursor-pointer items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g.url} alt={g.alt} className="h-14 w-14 rounded-lg object-cover" />
                  <span className={`min-w-0 flex-1 truncate ${g.active ? "" : "opacity-50"}`}>{g.alt}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider ${g.active ? "bg-green-100 text-green-900" : "bg-[#C9A8B8]/40"}`}>{g.active ? "Shown" : "Hidden"}</span>
                </summary>
                <ActionForm action={updateGalleryItem} className="mt-4 grid gap-3 sm:grid-cols-2" successText="Changes saved.">
                  <input type="hidden" name="id" value={g.id} />
                  <label className="text-xs sm:col-span-2">Description (at least 3 characters)<input name="alt" required minLength={3} maxLength={200} defaultValue={g.alt} className={input} /></label>
                  <label className="text-xs">Category<CatSelect value={g.categoryId} /></label>
                  <label className="text-xs">Order<input name="sortOrder" type="number" min="0" defaultValue={g.sortOrder} className={input} /></label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="inHero" defaultChecked={g.inHero} /> In home page scene</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={g.active} /> Visible on site</label>
                  <div className="sm:col-span-2"><SubmitButton>Save changes</SubmitButton></div>
                </ActionForm>
                <ActionForm action={deleteGalleryItem} className="mt-3" successText="Photo deleted.">
                  <input type="hidden" name="id" value={g.id} />
                  <SubmitButton className={danger} pendingText="Deleting..." confirmText="Delete this photo permanently? This cannot be undone.">Delete photo permanently</SubmitButton>
                </ActionForm>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
