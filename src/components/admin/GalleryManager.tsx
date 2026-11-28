"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ActionForm, { SubmitButton } from "@/components/admin/ActionForm";
import Modal from "@/components/admin/Modal";

export type GalleryItem = { id: number; url: string; alt: string; categoryId: number | null; sortOrder: number; inHero: boolean; active: boolean };
type Cat = { id: number; name: string };
type Action = (formData: FormData) => void | Promise<void>;
type Mode = { type: "preview" | "edit" | "delete"; item: GalleryItem } | null;

const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

const input = "mt-1 w-full rounded-lg border border-[#C9A8B8] bg-white px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#4A355B]";
const primary = "rounded-full bg-[#4A355B] px-6 py-3 text-xs uppercase tracking-widest text-[#FFFCF4] transition hover:bg-[#3a2a48] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A355B]";
const outline = "rounded-full border border-[#C9A8B8] px-4 py-1.5 text-xs transition hover:bg-[#4A355B] hover:text-[#FFFCF4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#4A355B] disabled:opacity-50";
const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;

// Same upload API as before (/api/admin/upload), but with real progress.
function uploadFile(file: File, onProgress: (p: number) => void, ref: React.MutableRefObject<XMLHttpRequest | null>): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    ref.current = xhr;
    xhr.open("POST", "/api/admin/upload");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      try {
        const j = JSON.parse(xhr.responseText) as { url?: string; error?: string };
        if (xhr.status >= 200 && xhr.status < 300 && j.url) resolve(j.url);
        else reject(new Error(j.error ?? "The upload failed. Please try again."));
      } catch {
        reject(new Error("The upload failed. Please try again."));
      }
    };
    xhr.onerror = () => reject(new Error("Network problem during the upload. Please check your connection and try again."));
    xhr.onabort = () => reject(new Error("cancelled"));
    const fd = new FormData();
    fd.set("bucket", "gallery");
    fd.set("file", file);
    xhr.send(fd);
  });
}

export default function GalleryManager({
  items,
  cats,
  loadError,
  addAction,
  updateAction,
  deleteAction,
}: {
  items: GalleryItem[];
  cats: Cat[];
  loadError: boolean;
  addAction: Action;
  updateAction: Action;
  deleteAction: Action;
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);

  const [pageMsg, setPageMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [filter, setFilter] = useState<number | "none" | "all">("all");
  const [mode, setMode] = useState<Mode>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [alt, setAlt] = useState("");
  const [catId, setCatId] = useState("");
  const [order, setOrder] = useState("0");
  const [hero, setHero] = useState(true);
  const [phase, setPhase] = useState<"idle" | "uploading" | "saving">("idle");
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");

  const busy = phase !== "idle";
  const catName = (id: number | null) => cats.find((c) => c.id === id)?.name ?? "No category";

  useEffect(() => {
    if (!pageMsg) return;
    const t = setTimeout(() => setPageMsg(null), 6000);
    return () => clearTimeout(t);
  }, [pageMsg]);

  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const u = URL.createObjectURL(file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  const shown = useMemo(
    () => items.filter((i) => (filter === "all" ? true : filter === "none" ? i.categoryId === null : i.categoryId === filter)),
    [items, filter],
  );

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!ACCEPTED.includes(f.type)) {
      setPageMsg({ ok: false, text: `"${f.name}" is not a supported image type. Please choose a JPG, PNG or WebP photo.` });
      return;
    }
    if (f.size > MAX_BYTES) {
      setPageMsg({ ok: false, text: `"${f.name}" is ${mb(f.size)}, which is over the 5 MB limit. Please choose a smaller photo.` });
      return;
    }
    setPageMsg(null);
    setAlt("");
    setCatId("");
    setOrder("0");
    setHero(true);
    setProgress(0);
    setUploadError("");
    setPhase("idle");
    setFile(f);
  }

  function closeUpload() {
    if (phase === "saving") return;
    xhrRef.current?.abort();
    setFile(null);
    setPhase("idle");
  }

  async function save() {
    if (!file || busy) return;
    if (alt.trim().length < 3) {
      setUploadError("Please add a short description of at least 3 characters.");
      return;
    }
    setUploadError("");
    setPhase("uploading");
    setProgress(0);
    try {
      const url = await uploadFile(file, setProgress, xhrRef);
      setPhase("saving");
      const fd = new FormData();
      fd.set("url", url);
      fd.set("alt", alt.trim());
      fd.set("categoryId", catId);
      fd.set("sortOrder", order || "0");
      if (hero) fd.set("inHero", "on");
      await addAction(fd);
      setFile(null);
      setPhase("idle");
      setPageMsg({ ok: true, text: "Image added. It now appears on the public gallery." });
      router.refresh();
    } catch (e) {
      setPhase("idle");
      const m = e instanceof Error ? e.message : "";
      if (m === "cancelled") return;
      setUploadError(m && !m.startsWith("An error occurred") ? m : "Could not save the image. Please check the details and try again.");
    }
  }

  const closeMode = () => setMode(null);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-xl">
          <h1 className="font-serif text-3xl">Gallery</h1>
          <p className="mt-1 text-sm opacity-75">
            These images appear on the public website: in the Gallery page and in the home page scene. Changes show up straight away.
          </p>
        </div>
        <div>
          <button type="button" onClick={() => fileInput.current?.click()} className={primary}>
            + Upload Image
          </button>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={onPick} className="hidden" />
          <p className="mt-2 text-right text-xs opacity-60">JPG, PNG or WebP, up to 5 MB</p>
        </div>
      </div>

      {loadError && (
        <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          Could not load the gallery right now. Check your connection and refresh the page.
        </div>
      )}

      {pageMsg && (
        <div role={pageMsg.ok ? "status" : "alert"} className={`flex items-start justify-between gap-4 rounded-xl border p-4 text-sm ${pageMsg.ok ? "border-green-300 bg-green-50 text-green-900" : "border-red-300 bg-red-50 text-red-900"}`}>
          <span>{pageMsg.text}</span>
          <button type="button" onClick={() => setPageMsg(null)} aria-label="Dismiss" className="shrink-0 underline">Dismiss</button>
        </div>
      )}

      {items.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
          {(["all", ...cats.map((c) => c.id), "none"] as (number | "none" | "all")[]).map((f) => (
            <button
              key={String(f)}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`rounded-full border px-4 py-1.5 text-xs transition ${filter === f ? "border-[#4A355B] bg-[#4A355B] text-[#FFFCF4]" : "border-[#C9A8B8] hover:bg-[#BFA2DC]/25"}`}
            >
              {f === "all" ? `All (${items.length})` : f === "none" ? "No category" : catName(f)}
            </button>
          ))}
        </div>
      )}

      {items.length === 0 && !loadError ? (
        <div className="rounded-2xl border border-dashed border-[#C9A8B8] p-10 text-center">
          <p className="font-serif text-2xl">No images yet</p>
          <p className="mx-auto mt-2 max-w-sm text-sm opacity-70">Press Upload Image to add your first nail art photo. It will appear on the website gallery and the home page.</p>
          <button type="button" onClick={() => fileInput.current?.click()} className={`${primary} mt-5`}>+ Upload Image</button>
        </div>
      ) : shown.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#C9A8B8] p-5 text-sm opacity-70">No images in this category.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((g) => (
            <li key={g.id} className="flex flex-col overflow-hidden rounded-2xl border border-[#C9A8B8]/60 bg-white">
              <div className="relative aspect-[4/5] bg-[#C9A8B8]/20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.url} alt={g.alt} loading="lazy" className={`h-full w-full object-cover ${g.active ? "" : "opacity-50"}`} />
                <div className="absolute left-2 top-2 flex flex-wrap gap-1">
                  {!g.active && <span className="rounded-full bg-[#4A355B] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[#FFFCF4]">Hidden</span>}
                  {g.inHero && <span className="rounded-full bg-[#BFA2DC] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[#4A355B]">Home scene</span>}
                </div>
              </div>
              <div className="flex flex-1 flex-col p-3">
                <p className="truncate text-sm font-medium" title={g.alt}>{g.alt}</p>
                <p className="mt-0.5 truncate text-xs opacity-70">{catName(g.categoryId)} &middot; Order {g.sortOrder}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setMode({ type: "preview", item: g })} className={outline}>Preview</button>
                  <button type="button" onClick={() => setMode({ type: "edit", item: g })} className={outline}>Edit</button>
                  <button type="button" onClick={() => setMode({ type: "delete", item: g })} className={`${outline} border-red-300 text-red-800 hover:bg-red-800`}>Delete</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={Boolean(file)} onClose={closeUpload} title="Upload image">
        {file && (
          <div className="space-y-4">
            <div className="flex justify-center rounded-xl bg-[#C9A8B8]/20 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {preview && <img src={preview} alt="Preview of the chosen image" className="max-h-64 w-auto rounded-lg object-contain" />}
            </div>
            <p className="truncate text-xs opacity-70">{file.name} &middot; {mb(file.size)}</p>

            <label className="block text-xs">
              Description (at least 3 characters, for accessibility and search)
              <input value={alt} onChange={(e) => setAlt(e.target.value)} minLength={3} maxLength={200} disabled={busy} placeholder="For example, Pink chrome almond set" className={input} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs">
                Category
                <select value={catId} onChange={(e) => setCatId(e.target.value)} disabled={busy} className={input}>
                  <option value="">No category</option>
                  {cats.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </label>
              <label className="block text-xs">
                Order (smaller shows first)
                <input type="number" min="0" value={order} onChange={(e) => setOrder(e.target.value)} disabled={busy} className={input} />
              </label>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={hero} onChange={(e) => setHero(e.target.checked)} disabled={busy} /> Show in the home page scene
            </label>

            {busy && (
              <div role="status" aria-live="polite">
                <div className="h-2 overflow-hidden rounded-full bg-[#C9A8B8]/40">
                  <div className="h-full rounded-full bg-[#4A355B] transition-[width]" style={{ width: phase === "saving" ? "100%" : `${progress}%` }} />
                </div>
                <p className="mt-1 text-xs">{phase === "uploading" ? `Uploading... ${progress}%` : "Saving..."}</p>
              </div>
            )}
            {uploadError && <p role="alert" className="text-sm text-red-800">{uploadError}</p>}

            <div className="flex flex-wrap justify-end gap-3">
              <button type="button" onClick={closeUpload} disabled={phase === "saving"} className={outline}>Cancel</button>
              <button type="button" onClick={save} disabled={busy || alt.trim().length < 3} className={primary}>
                {phase === "uploading" ? "Uploading..." : phase === "saving" ? "Saving..." : "Upload and save"}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={mode?.type === "preview"} onClose={closeMode} title="Preview" wide>
        {mode?.type === "preview" && (
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mode.item.url} alt={mode.item.alt} className="mx-auto max-h-[65vh] w-auto rounded-xl object-contain" />
            <p className="mt-3 text-sm">{mode.item.alt}</p>
            <p className="text-xs opacity-70">{catName(mode.item.categoryId)} &middot; Order {mode.item.sortOrder} &middot; {mode.item.active ? "Visible on site" : "Hidden"}</p>
          </div>
        )}
      </Modal>

      <Modal open={mode?.type === "edit"} onClose={closeMode} title="Edit image details">
        {mode?.type === "edit" && (
          <ActionForm action={updateAction} className="grid gap-3 sm:grid-cols-2" successText="Changes saved." onSuccess={closeMode}>
            <input type="hidden" name="id" value={mode.item.id} />
            <div className="flex items-center gap-3 sm:col-span-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mode.item.url} alt="" className="h-16 w-16 rounded-lg object-cover" />
              <p className="text-xs opacity-70">The photo itself can't be changed. To replace it, upload a new image and delete this one.</p>
            </div>
            <label className="text-xs sm:col-span-2">Description (at least 3 characters)<input name="alt" required minLength={3} maxLength={200} defaultValue={mode.item.alt} className={input} /></label>
            <label className="text-xs">
              Category
              <select name="categoryId" defaultValue={mode.item.categoryId ?? ""} className={input}>
                <option value="">No category</option>
                {cats.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <label className="text-xs">Order<input name="sortOrder" type="number" min="0" defaultValue={mode.item.sortOrder} className={input} /></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="inHero" defaultChecked={mode.item.inHero} /> In the home page scene</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={mode.item.active} /> Visible on site</label>
            <div className="flex justify-end gap-3 sm:col-span-2">
              <button type="button" onClick={closeMode} className={outline}>Cancel</button>
              <SubmitButton>Save changes</SubmitButton>
            </div>
          </ActionForm>
        )}
      </Modal>

      <Modal open={mode?.type === "delete"} onClose={closeMode} title="Delete this image?">
        {mode?.type === "delete" && (
          <ActionForm action={deleteAction} className="space-y-4" successText="Image deleted." onSuccess={closeMode}>
            <input type="hidden" name="id" value={mode.item.id} />
            <div className="flex items-center gap-4 rounded-xl bg-[#C9A8B8]/20 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mode.item.url} alt="" className="h-20 w-16 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0">
                <p className="truncate font-medium" title={mode.item.alt}>&ldquo;{mode.item.alt}&rdquo;</p>
                <p className="text-xs opacity-70">{catName(mode.item.categoryId)}</p>
              </div>
            </div>
            <p className="text-sm">This removes the image from the website and deletes the file. This cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={closeMode} className={outline}>Cancel</button>
              <SubmitButton pendingText="Deleting..." className="rounded-full bg-red-800 px-5 py-2 text-xs uppercase tracking-widest text-white transition hover:bg-red-900 disabled:opacity-50">Delete image</SubmitButton>
            </div>
          </ActionForm>
        )}
      </Modal>
    </div>
  );
}
