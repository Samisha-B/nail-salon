import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin";
import { uploadObject, type Bucket } from "@/lib/storage";

const MB = 1024 * 1024;
const ALLOWED: Record<string, { ext: string; max: number; video: boolean }> = {
  "image/jpeg": { ext: "jpg", max: 5 * MB, video: false },
  "image/png": { ext: "png", max: 5 * MB, video: false },
  "image/webp": { ext: "webp", max: 5 * MB, video: false },
  "video/mp4": { ext: "mp4", max: 30 * MB, video: true },
  "video/webm": { ext: "webm", max: 30 * MB, video: true },
  "video/quicktime": { ext: "mov", max: 30 * MB, video: true },
};

export async function POST(req: Request) {
  const admin = await requireAdminApi();
  if (!admin) return NextResponse.json({ error: "Not allowed" }, { status: 403 });

  const form = await req.formData();
  const bucket = form.get("bucket");
  const file = form.get("file");
  if (bucket !== "gallery" && bucket !== "reels") return NextResponse.json({ error: "Bad bucket" }, { status: 400 });
  if (!(file instanceof File)) return NextResponse.json({ error: "No file" }, { status: 400 });

  const rule = ALLOWED[file.type];
  if (!rule) return NextResponse.json({ error: "Use JPG, PNG, WebP, MP4, WebM or MOV" }, { status: 415 });
  if (rule.video && bucket === "gallery") return NextResponse.json({ error: "Gallery takes images only" }, { status: 415 });
  if (file.size > rule.max) {
    return NextResponse.json({ error: `File too large (max ${rule.max / MB} MB)` }, { status: 413 });
  }

  try {
    const path = `${new Date().getFullYear()}/${crypto.randomUUID()}.${rule.ext}`;
    const url = await uploadObject(bucket as Bucket, path, await file.arrayBuffer(), file.type);
    return NextResponse.json({ url });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Upload failed" }, { status: 500 });
  }
}
