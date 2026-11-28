export type Bucket = "gallery" | "reels";

const base = () => process.env.NEXT_PUBLIC_SUPABASE_URL!;

function authHeaders(): Record<string, string> {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  const h: Record<string, string> = { apikey: key };
  if (key.startsWith("eyJ")) h.Authorization = `Bearer ${key}`;
  return h;
}

export const publicUrl = (bucket: Bucket, path: string) =>
  `${base()}/storage/v1/object/public/${bucket}/${path}`;

export function pathFromUrl(url: string, bucket: Bucket): string | null {
  const prefix = `${base()}/storage/v1/object/public/${bucket}/`;
  return url.startsWith(prefix) ? url.slice(prefix.length) : null;
}

export async function uploadObject(bucket: Bucket, path: string, body: ArrayBuffer, contentType: string) {
  const res = await fetch(`${base()}/storage/v1/object/${bucket}/${path}`, {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": contentType, "cache-control": "max-age=31536000" },
    body,
  });
  if (!res.ok) throw new Error(`Upload failed (${res.status}): ${await res.text()}`);
  return publicUrl(bucket, path);
}

export async function removeObject(url: string | null, bucket: Bucket) {
  if (!url) return;
  const path = pathFromUrl(url, bucket);
  if (!path) return;
  await fetch(`${base()}/storage/v1/object/${bucket}/${path}`, { method: "DELETE", headers: authHeaders() });
}
