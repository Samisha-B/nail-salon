"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { pathFromUrl, removeObject } from "@/lib/storage";
import { reels } from "@/db/schema";

const meta = {
  caption: z.string().trim().max(200),
  clientHandle: z.string().trim().max(60),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
};

function fail(error: z.ZodError): never {
  throw new Error(error.issues[0]?.message ?? "Invalid input");
}

function refresh() {
  revalidatePath("/admin/reels");
  revalidatePath("/", "layout");
}

export async function addReel(formData: FormData) {
  const admin = await requireAdmin();
  const videoUrl = String(formData.get("videoUrl") ?? "");
  const posterUrl = String(formData.get("posterUrl") ?? "");
  const externalLink = String(formData.get("externalLink") ?? "").trim();

  if (videoUrl && !pathFromUrl(videoUrl, "reels")) throw new Error("Invalid video");
  if (posterUrl && !pathFromUrl(posterUrl, "reels")) throw new Error("Invalid cover image");
  if (externalLink && !z.string().url().startsWith("https://").safeParse(externalLink).success) {
    throw new Error("Link must start with https://");
  }
  if (!videoUrl && !externalLink) throw new Error("Upload a video or paste an Instagram link");
  if (formData.get("consent") !== "on") throw new Error("Tick the box to confirm the client agreed to be featured");

  const parsed = z.object(meta).safeParse(Object.fromEntries(formData));
  if (!parsed.success) fail(parsed.error);
  const values = {
    ...parsed.data,
    videoUrl: videoUrl || null,
    posterUrl: posterUrl || null,
    externalLink: externalLink || null,
    consent: true,
  };
  const { db, close } = getDb();
  try {
    const [row] = await db.insert(reels).values(values).returning({ id: reels.id });
    await audit(db, admin.id, "create", "reel", row.id, values);
  } finally {
    await close();
  }
  refresh();
}

export async function updateReel(formData: FormData) {
  const admin = await requireAdmin();
  const parsed = z.object({ id: z.coerce.number().int().positive(), ...meta }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) fail(parsed.error);
  const { id, ...rest } = parsed.data;
  const consent = formData.get("consent") === "on";
  const active = formData.get("active") === "on" && consent;

  // Optional: a new cover image. Left empty, the existing cover is kept.
  const posterUrl = String(formData.get("posterUrl") ?? "");
  if (posterUrl && !pathFromUrl(posterUrl, "reels")) throw new Error("Invalid cover image");

  const values = { ...rest, consent, active };
  const { db, close } = getDb();
  let oldPoster: string | null = null;
  try {
    if (posterUrl) {
      const rows = await db.select({ posterUrl: reels.posterUrl }).from(reels).where(eq(reels.id, id)).limit(1);
      oldPoster = rows[0]?.posterUrl ?? null;
    }
    await db.update(reels).set(posterUrl ? { ...values, posterUrl } : values).where(eq(reels.id, id));
    await audit(db, admin.id, "update", "reel", id, posterUrl ? { ...values, posterUrl } : values);
  } finally {
    await close();
  }
  if (oldPoster && oldPoster !== posterUrl) {
    try {
      await removeObject(oldPoster, "reels");
    } catch {
      // the row is updated; a stray file is harmless
    }
  }
  refresh();
}

export async function deleteReel(formData: FormData) {
  const admin = await requireAdmin();
  const id = z.coerce.number().int().positive().parse(formData.get("id"));
  const { db, close } = getDb();
  let video: string | null = null;
  let poster: string | null = null;
  try {
    const rows = await db.select().from(reels).where(eq(reels.id, id)).limit(1);
    video = rows[0]?.videoUrl ?? null;
    poster = rows[0]?.posterUrl ?? null;
    await db.delete(reels).where(eq(reels.id, id));
    await audit(db, admin.id, "delete", "reel", id, { video, poster });
  } finally {
    await close();
  }
  try {
    await removeObject(video, "reels");
    await removeObject(poster, "reels");
  } catch {
    // the row is gone; stray files are harmless
  }
  refresh();
}
