import { asc, desc } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { reels } from "@/db/schema";
import ReelsManager from "@/components/admin/ReelsManager";
import { addReel, deleteReel, updateReel } from "./actions";

export const dynamic = "force-dynamic";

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
    <ReelsManager
      loadError={error}
      reels={items.map((r) => ({
        id: r.id,
        videoUrl: r.videoUrl,
        posterUrl: r.posterUrl,
        externalLink: r.externalLink,
        caption: r.caption,
        clientHandle: r.clientHandle,
        sortOrder: r.sortOrder,
        consent: r.consent,
        active: r.active,
      }))}
      addAction={addReel}
      updateAction={updateReel}
      deleteAction={deleteReel}
    />
  );
}
