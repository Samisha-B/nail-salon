"use client";

import { useEffect, useRef, useState } from "react";

type Props = { name: string; bucket: "gallery" | "reels"; accept: string; label: string; required?: boolean };

export function UploadField({ name, bucket, accept, label, required = false }: Props) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fileRef.current?.setCustomValidity(busy ? "Please wait for the upload to finish." : "");
  }, [busy]);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setBusy(true);
    setErr("");
    setUrl("");
    const fd = new FormData();
    fd.set("bucket", bucket);
    fd.set("file", f);
    try {
      const r = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Upload failed");
      setUrl(j.url);
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Upload failed");
      if (fileRef.current) fileRef.current.value = "";
    } finally {
      setBusy(false);
    }
  }

  const isVideo = /\.(mp4|webm|mov)$/i.test(url);
  return (
    <div className="text-xs">
      <span>{label}</span>
      <input ref={fileRef} type="file" accept={accept} required={required} onChange={onChange} className="mt-1 block w-full text-sm" />
      <input type="hidden" name={name} value={url} />
      {busy && <p className="mt-1" role="status">Uploading...</p>}
      {err && <p className="mt-1 text-red-700" role="alert">{err} Please choose the file again.</p>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url && !isVideo && <img src={url} alt="" className="mt-2 h-24 rounded-lg object-cover" />}
      {url && isVideo && <video src={url} className="mt-2 h-32 rounded-lg" muted controls />}
      {url && <p className="mt-1 text-green-800">Uploaded. Now press the save button.</p>}
    </div>
  );
}
