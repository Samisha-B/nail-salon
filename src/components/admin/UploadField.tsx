"use client";

import { useEffect, useRef, useState } from "react";

type Props = { name: string; bucket: "gallery" | "reels"; accept: string; label: string; required?: boolean };

export function UploadField({ name, bucket, accept, label, required = false }: Props) {
  const [url, setUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const isVideoField = accept.includes("video");

  useEffect(() => {
    fileRef.current?.setCustomValidity(busy ? "Please wait for the upload to finish." : "");
  }, [busy]);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setBusy(true);
    setErr("");
    setUrl("");
    setFileName(f.name);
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
      setFileName("");
      if (fileRef.current) fileRef.current.value = "";
    } finally {
      setBusy(false);
    }
  }

  const isVideo = /\.(mp4|webm|mov)$/i.test(url);
  const noun = isVideoField ? "video" : "image";
  return (
    <div className="text-xs">
      <span className="block">{label}</span>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="rounded-full bg-[#4A355B] px-5 py-2 text-xs uppercase tracking-widest text-[#FFFCF4] transition hover:bg-[#3a2a48] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A355B]"
        >
          {busy ? "Uploading..." : url ? `Replace ${noun}` : `Upload ${noun}`}
        </button>
        <span className="min-w-0 flex-1 truncate opacity-70">{fileName || "No file chosen"}</span>
      </div>
      <input ref={fileRef} type="file" accept={accept} required={required} onChange={onChange} tabIndex={-1} className="sr-only" />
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
