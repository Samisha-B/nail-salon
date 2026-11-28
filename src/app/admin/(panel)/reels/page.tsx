import { asc, desc } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { reels } from "@/db/schema";
import { UploadField } from "@/components/admin/UploadField";
import { addReel, deleteReel, updateReel } from "./actions";

export const dynamic = "force-dynamic";

const input = "mt-1 w-full rounded-lg border border-[#C9A8B8] bg-white px-3 py-2 text-sm";
const btn = "rounded-full bg-[#4A355B] px-5 py-2 text-xs uppercase tracking-widest text-[#FFFCF4]";

export default async function ReelsAdminPage() {
  const { db, close } = getDb();
  let items: (typeof reels.$inferSelect)[] = [];
  try {
    items = await db.select().from(reels).orderBy(asc(reels.sortOrder), desc(reels.id));
  } finally {
    await close();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <h1 className="font-serif text-3xl">Reels</h1>

      <section className="rounded-2xl bg-[#BFA2DC]/20 p-5">
        <h2 className="mb-3 font-serif text-xl">Add a reel</h2>
        <p className="mb-3 text-xs opacity-70">Upload a short video (MP4, WebM or MOV, up to 30 MB), or paste an Instagram link instead.</p>
        <form action={addReel} className="grid gap-3 sm:grid-cols-2">
          <UploadField name="videoUrl" bucket="reels" accept="video/mp4,video/webm,video/quicktime" label="Video" />
          <UploadField name="posterUrl" bucket="reels" accept="image/jpeg,image/png,image/webp" label="Cover image (optional)" />
          <label className="text-xs sm:col-span-2">Or Instagram link<input name="externalLink" placeholder="https://www.instagram.com/reel/..." className={input} /></label>
          <label className="text-xs sm:col-span-2">Caption<input name="caption" className={input} /></label>
          <label className="text-xs">Client Instagram handle (optional)<input name="clientHandle" placeholder="@name" className={input} /></label>
          <label className="text-xs">Order<input name="sortOrder" type="number" min="0" defaultValue={0} className={input} /></label>
          <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="consent" /> The client agreed to be featured</label>
          <div className="sm:col-span-2"><button className={btn}>Save reel</button></div>
        </form>
      </section>

      <section>
        <h2 className="mb-3 font-serif text-xl">All reels ({items.length})</h2>
        {items.length === 0 && <p className="text-sm opacity-60">No reels yet.</p>}
        <ul className="space-y-2">
          {items.map((r) => (
            <li key={r.id} className="rounded-xl border border-[#C9A8B8]/60 bg-white p-4">
              <details>
                <summary className="flex cursor-pointer items-center gap-3">
                  {r.posterUrl ? <img src={r.posterUrl} alt="" className="h-14 w-14 rounded-lg object-cover" /> : <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-[#BFA2DC]/30 text-xs">Reel</span>}
                  <span className={r.active ? "" : "opacity-50"}>{r.caption || (r.externalLink ? "Instagram reel" : "Video reel")}{r.active ? "" : " (hidden)"}</span>
                </summary>
                {r.videoUrl && <video src={r.videoUrl} controls muted className="mt-4 max-h-64 rounded-lg" />}
                {r.externalLink && <p className="mt-4 break-all text-xs">{r.externalLink}</p>}
                <form action={updateReel} className="mt-4 grid gap-3 sm:grid-cols-2">
                  <input type="hidden" name="id" value={r.id} />
                  <label className="text-xs sm:col-span-2">Caption<input name="caption" defaultValue={r.caption ?? ""} className={input} /></label>
                  <label className="text-xs">Client handle<input name="clientHandle" defaultValue={r.clientHandle ?? ""} className={input} /></label>
                  <label className="text-xs">Order<input name="sortOrder" type="number" min="0" defaultValue={r.sortOrder} className={input} /></label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="consent" defaultChecked={r.consent} /> Client consent</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={r.active} /> Visible on site</label>
                  <div className="sm:col-span-2"><button className={btn}>Save changes</button></div>
                </form>
                <form action={deleteReel} className="mt-3">
                  <input type="hidden" name="id" value={r.id} />
                  <button className="text-xs text-red-800 underline">Delete reel permanently</button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
