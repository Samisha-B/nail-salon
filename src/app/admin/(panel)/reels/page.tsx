import { asc, desc } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { reels } from "@/db/schema";
import { UploadField } from "@/components/admin/UploadField";
import ActionForm, { SubmitButton } from "@/components/admin/ActionForm";
import { addReel, deleteReel, updateReel } from "./actions";

export const dynamic = "force-dynamic";

const input = "mt-1 w-full rounded-lg border border-[#C9A8B8] bg-white px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#4A355B]";
const danger = "text-xs text-red-800 underline disabled:opacity-50";

export default async function ReelsAdminPage() {
  const { db, close } = getDb();
  let items: (typeof reels.$inferSelect)[] = [];
  let error = false;
  try {
    items = await db.select().from(reels).orderBy(asc(reels.sortOrder), desc(reels.id));
  } catch {
    error = true;
  } finally {
    await close();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <div>
        <h1 className="font-serif text-3xl">Reels</h1>
        <p className="text-sm opacity-70">Short videos or Instagram links shown on the website. Changes appear straight away.</p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          Could not load reels right now. Check your connection and refresh the page.
        </div>
      )}

      <section className="rounded-2xl bg-[#BFA2DC]/20 p-5">
        <h2 className="mb-3 font-serif text-xl">Add a reel</h2>
        <p className="mb-3 text-xs opacity-70">Upload a short video (MP4, WebM or MOV, up to 30 MB), or paste an Instagram link instead. Wait for &ldquo;Uploaded&rdquo; before saving.</p>
        <ActionForm action={addReel} className="grid gap-3 sm:grid-cols-2" successText="Reel saved." resetOnSuccess>
          <UploadField name="videoUrl" bucket="reels" accept="video/mp4,video/webm,video/quicktime" label="Video" />
          <UploadField name="posterUrl" bucket="reels" accept="image/jpeg,image/png,image/webp" label="Cover image (optional)" />
          <label className="text-xs sm:col-span-2">Or Instagram link<input name="externalLink" placeholder="https://www.instagram.com/reel/..." className={input} /></label>
          <label className="text-xs sm:col-span-2">Caption<input name="caption" className={input} /></label>
          <label className="text-xs">Client Instagram handle (optional)<input name="clientHandle" placeholder="@name" className={input} /></label>
          <label className="text-xs">Order<input name="sortOrder" type="number" min="0" defaultValue={0} className={input} /></label>
          <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="consent" /> The client agreed to be featured</label>
          <div className="sm:col-span-2"><SubmitButton pendingText="Saving reel...">Save reel</SubmitButton></div>
        </ActionForm>
      </section>

      <section>
        <h2 className="mb-3 font-serif text-xl">All reels ({items.length})</h2>
        {items.length === 0 && !error && <p className="rounded-xl border border-dashed border-[#C9A8B8] p-5 text-sm opacity-70">No reels yet. Add your first one above.</p>}
        <ul className="space-y-2">
          {items.map((r) => (
            <li key={r.id} className="rounded-xl border border-[#C9A8B8]/60 bg-white p-4">
              <details>
                <summary className="flex cursor-pointer items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {r.posterUrl ? <img src={r.posterUrl} alt="" className="h-14 w-14 rounded-lg object-cover" /> : <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-[#BFA2DC]/30 text-xs">Reel</span>}
                  <span className={`min-w-0 flex-1 truncate ${r.active ? "" : "opacity-50"}`}>{r.caption || (r.externalLink ? "Instagram reel" : "Video reel")}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider ${r.active ? "bg-green-100 text-green-900" : "bg-[#C9A8B8]/40"}`}>{r.active ? "Shown" : "Hidden"}</span>
                </summary>
                {r.videoUrl && <video src={r.videoUrl} controls muted className="mt-4 max-h-64 rounded-lg" />}
                {r.externalLink && <p className="mt-4 break-all text-xs">{r.externalLink}</p>}
                <ActionForm action={updateReel} className="mt-4 grid gap-3 sm:grid-cols-2" successText="Changes saved.">
                  <input type="hidden" name="id" value={r.id} />
                  <label className="text-xs sm:col-span-2">Caption<input name="caption" defaultValue={r.caption ?? ""} className={input} /></label>
                  <label className="text-xs">Client handle<input name="clientHandle" defaultValue={r.clientHandle ?? ""} className={input} /></label>
                  <label className="text-xs">Order<input name="sortOrder" type="number" min="0" defaultValue={r.sortOrder} className={input} /></label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="consent" defaultChecked={r.consent} /> Client consent</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={r.active} /> Visible on site</label>
                  <div className="sm:col-span-2"><SubmitButton>Save changes</SubmitButton></div>
                </ActionForm>
                <ActionForm action={deleteReel} className="mt-3" successText="Reel deleted.">
                  <input type="hidden" name="id" value={r.id} />
                  <SubmitButton className={danger} pendingText="Deleting..." confirmText="Delete this reel permanently? This cannot be undone.">Delete reel permanently</SubmitButton>
                </ActionForm>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
