"use client";

import { useEffect, useRef, useState } from "react";
import ActionForm, { SubmitButton } from "@/components/admin/ActionForm";
import Modal from "@/components/admin/Modal";
import { UploadField } from "@/components/admin/UploadField";

export type ReelItem = {
  id: number;
  videoUrl: string | null;
  posterUrl: string | null;
  externalLink: string | null;
  caption: string | null;
  clientHandle: string | null;
  sortOrder: number;
  consent: boolean;
  active: boolean;
};
type Action = (formData: FormData) => void | Promise<void>;
type Mode = { type: "add" } | { type: "preview" | "edit" | "delete"; reel: ReelItem } | null;

const input = "mt-1 w-full rounded-lg border border-[#C9A8B8] bg-white px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#4A355B]";
const primary = "rounded-full bg-[#4A355B] px-6 py-3 text-xs uppercase tracking-widest text-[#FFFCF4] transition hover:bg-[#3a2a48] active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A355B]";
const outline = "rounded-full border border-[#C9A8B8] px-4 py-1.5 text-xs transition hover:bg-[#4A355B] hover:text-[#FFFCF4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#4A355B]";

const title = (r: ReelItem) => r.caption || (r.externalLink && !r.videoUrl ? "Instagram reel" : "Video reel");

function PlayBadge() {
  return (
    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#4A355B]/75 text-[#FFFCF4] backdrop-blur-sm">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
    </span>
  );
}

// Thumbnail (poster or first frame). Mouse hover plays a muted preview inside the same 9:16 box; on touch screens a tap
// starts and stops it. The parent only ever marks one reel active, so only one video plays at a time.
function Thumb({ reel, active, onEnter, onLeave, onToggle }: { reel: ReelItem; active: boolean; onEnter: () => void; onLeave: () => void; onToggle: () => void }) {
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const lastType = useRef("mouse");
  const hasVideo = Boolean(reel.videoUrl) && !failed;
  const poster = reel.posterUrl;

  // No cover image: the first frame of the video is the thumbnail, and the same element plays on activation.
  useEffect(() => {
    const v = video.current;
    if (!v || poster) return;
    if (active) {
      v.currentTime = 0;
      v.play().catch(() => setFailed(true));
    } else {
      v.pause();
      v.currentTime = 0.1;
    }
  }, [active, poster]);

  useEffect(() => {
    if (!active) setPlaying(false);
  }, [active]);

  return (
    <button
      type="button"
      aria-label={hasVideo ? `Preview ${title(reel)}` : title(reel)}
      aria-pressed={active}
      onPointerDown={(e) => {
        lastType.current = e.pointerType;
      }}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") onEnter();
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") onLeave();
      }}
      onClick={(e) => {
        if (lastType.current === "mouse" && e.detail > 0) return;
        onToggle();
      }}
      className="relative block aspect-[9/16] w-full overflow-hidden bg-[#4A355B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#BFA2DC]"
    >
      {poster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      ) : hasVideo ? (
        <video ref={video} src={`${reel.videoUrl}#t=0.1`} preload="metadata" muted loop playsInline onPlaying={() => setPlaying(true)} onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center text-xs text-[#FFFCF4]/90">
          <span className="font-serif text-xl">{reel.externalLink ? "Instagram link" : "Reel"}</span>
          <span>{failed ? "Video unavailable" : "No cover image yet. Add one with Edit."}</span>
        </span>
      )}

      {poster && active && hasVideo && (
        <video
          src={reel.videoUrl ?? undefined}
          autoPlay
          muted
          loop
          playsInline
          onPlaying={() => setPlaying(true)}
          onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full bg-[#4A355B] object-cover transition-opacity duration-300 ${playing ? "opacity-100" : "opacity-0"}`}
        />
      )}

      {hasVideo && (
        <span className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-300 ${active && playing ? "opacity-0" : "opacity-100"}`}>
          <PlayBadge />
        </span>
      )}
      {failed && reel.videoUrl && (
        <span className="pointer-events-none absolute inset-x-2 bottom-2 rounded-lg bg-[#4A355B]/85 px-2 py-1 text-center text-[11px] text-[#FFFCF4]">Video could not be loaded</span>
      )}
    </button>
  );
}

export default function ReelsManager({
  reels,
  loadError,
  addAction,
  updateAction,
  deleteAction,
}: {
  reels: ReelItem[];
  loadError: boolean;
  addAction: Action;
  updateAction: Action;
  deleteAction: Action;
}) {
  const [activeId, setActiveId] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>(null);
  const close = () => setMode(null);

  // Stop the preview when the tab is hidden or the page is left.
  useEffect(() => {
    const stop = () => setActiveId(null);
    const onVis = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", stop);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", stop);
    };
  }, []);

  function open(m: Mode) {
    setActiveId(null);
    setMode(m);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-xl">
          <h1 className="font-serif text-3xl">Reels</h1>
          <p className="mt-1 text-sm opacity-75">Short videos and Instagram links shown on the website. Hover over a reel to preview it, or tap it on a phone. Instagram links need a cover image, because Instagram does not share thumbnails.</p>
        </div>
        <button type="button" onClick={() => open({ type: "add" })} className={primary}>+ Add reel</button>
      </div>

      {loadError && (
        <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          Could not load reels right now. Check your connection and refresh the page.
        </div>
      )}

      {reels.length === 0 && !loadError ? (
        <div className="rounded-2xl border border-dashed border-[#C9A8B8] p-10 text-center">
          <p className="font-serif text-2xl">No reels yet</p>
          <p className="mx-auto mt-2 max-w-sm text-sm opacity-70">Add a short video or paste an Instagram link to show it on the website.</p>
          <button type="button" onClick={() => open({ type: "add" })} className={`${primary} mt-5`}>+ Add reel</button>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {reels.map((r) => (
            <li key={r.id} className="flex flex-col overflow-hidden rounded-2xl border border-[#C9A8B8]/60 bg-white">
              <div className={r.active ? "" : "opacity-60"}>
                <Thumb
                  reel={r}
                  active={activeId === r.id}
                  onEnter={() => setActiveId(r.id)}
                  onLeave={() => setActiveId((cur) => (cur === r.id ? null : cur))}
                  onToggle={() => setActiveId((cur) => (cur === r.id ? null : r.id))}
                />
              </div>
              <div className="flex flex-1 flex-col p-3">
                <p className="truncate text-sm font-medium" title={title(r)}>{title(r)}</p>
                <p className="mt-0.5 truncate text-xs opacity-70">{r.clientHandle ? `${r.clientHandle} \u00b7 ` : ""}Order {r.sortOrder}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider ${r.active ? "bg-green-100 text-green-900" : "bg-[#C9A8B8]/40"}`}>{r.active ? "Shown" : "Hidden"}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider ${r.consent ? "bg-[#BFA2DC]/40" : "bg-amber-100 text-amber-900"}`}>{r.consent ? "Consent" : "No consent"}</span>
                  {!r.posterUrl && !r.videoUrl && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-900">No cover</span>}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => open({ type: "preview", reel: r })} className={outline}>Preview</button>
                  <button type="button" onClick={() => open({ type: "edit", reel: r })} className={outline}>Edit</button>
                  <button type="button" onClick={() => open({ type: "delete", reel: r })} className={`${outline} border-red-300 text-red-800 hover:bg-red-800`}>Delete</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={mode?.type === "add"} onClose={close} title="Add a reel">
        {mode?.type === "add" && (
          <ActionForm action={addAction} className="grid gap-3 sm:grid-cols-2" successText="Reel saved." onSuccess={close}>
            <p className="text-xs opacity-70 sm:col-span-2">Upload a short video (MP4, WebM or MOV, up to 30 MB), or paste an Instagram link instead. Wait for &ldquo;Uploaded&rdquo; before saving.</p>
            <UploadField name="videoUrl" bucket="reels" accept="video/mp4,video/webm,video/quicktime" label="Video" />
            <UploadField name="posterUrl" bucket="reels" accept="image/jpeg,image/png,image/webp" label="Cover image (needed for Instagram links, vertical 9:16 works best)" />
            <label className="text-xs sm:col-span-2">Or Instagram link<input name="externalLink" placeholder="https://www.instagram.com/reel/..." className={input} /></label>
            <label className="text-xs sm:col-span-2">Caption<input name="caption" className={input} /></label>
            <label className="text-xs">Client Instagram handle (optional)<input name="clientHandle" placeholder="@name" className={input} /></label>
            <label className="text-xs">Order<input name="sortOrder" type="number" min="0" defaultValue={0} className={input} /></label>
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="consent" /> The client agreed to be featured</label>
            <div className="flex justify-end gap-3 sm:col-span-2">
              <button type="button" onClick={close} className={outline}>Cancel</button>
              <SubmitButton pendingText="Saving reel...">Save reel</SubmitButton>
            </div>
          </ActionForm>
        )}
      </Modal>

      <Modal open={mode?.type === "preview"} onClose={close} title="Preview">
        {mode?.type === "preview" && (
          <div>
            {mode.reel.videoUrl ? (
              <video src={mode.reel.videoUrl} poster={mode.reel.posterUrl ?? undefined} controls autoPlay muted playsInline className="mx-auto max-h-[65vh] w-auto rounded-xl bg-[#4A355B]" />
            ) : mode.reel.externalLink ? (
              <div className="space-y-3">
                {mode.reel.posterUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={mode.reel.posterUrl} alt="" className="mx-auto max-h-[55vh] w-auto rounded-xl object-contain" />
                )}
                <a href={mode.reel.externalLink} target="_blank" rel="noreferrer" className="block break-all text-sm underline">{mode.reel.externalLink}</a>
              </div>
            ) : (
              <p className="text-sm opacity-70">This reel has no video or link.</p>
            )}
            <p className="mt-3 text-sm">{title(mode.reel)}</p>
          </div>
        )}
      </Modal>

      <Modal open={mode?.type === "edit"} onClose={close} title="Edit reel">
        {mode?.type === "edit" && (
          <ActionForm action={updateAction} className="grid gap-3 sm:grid-cols-2" successText="Changes saved." onSuccess={close}>
            <input type="hidden" name="id" value={mode.reel.id} />
            <div className="flex items-start gap-3 sm:col-span-2">
              {mode.reel.posterUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mode.reel.posterUrl} alt="Current cover image" className="h-28 w-16 shrink-0 rounded-lg object-cover" />
              ) : (
                <span className="flex h-28 w-16 shrink-0 items-center justify-center rounded-lg bg-[#4A355B] px-1 text-center text-[10px] text-[#FFFCF4]">No cover</span>
              )}
              <div className="min-w-0 flex-1">
                <UploadField name="posterUrl" bucket="reels" accept="image/jpeg,image/png,image/webp" label={mode.reel.posterUrl ? "Replace the cover image (optional)" : "Add a cover image (vertical 9:16 works best)"} />
              </div>
            </div>
            <label className="text-xs sm:col-span-2">Caption<input name="caption" defaultValue={mode.reel.caption ?? ""} className={input} /></label>
            <label className="text-xs">Client handle<input name="clientHandle" defaultValue={mode.reel.clientHandle ?? ""} className={input} /></label>
            <label className="text-xs">Order<input name="sortOrder" type="number" min="0" defaultValue={mode.reel.sortOrder} className={input} /></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="consent" defaultChecked={mode.reel.consent} /> Client consent</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={mode.reel.active} /> Visible on site</label>
            <div className="flex justify-end gap-3 sm:col-span-2">
              <button type="button" onClick={close} className={outline}>Cancel</button>
              <SubmitButton>Save changes</SubmitButton>
            </div>
          </ActionForm>
        )}
      </Modal>

      <Modal open={mode?.type === "delete"} onClose={close} title="Delete this reel?">
        {mode?.type === "delete" && (
          <ActionForm action={deleteAction} className="space-y-4" successText="Reel deleted." onSuccess={close}>
            <input type="hidden" name="id" value={mode.reel.id} />
            <div className="flex items-center gap-4 rounded-xl bg-[#C9A8B8]/20 p-3">
              {mode.reel.posterUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mode.reel.posterUrl} alt="" className="h-24 w-14 shrink-0 rounded-lg object-cover" />
              ) : (
                <span className="flex h-24 w-14 shrink-0 items-center justify-center rounded-lg bg-[#4A355B] text-[10px] text-[#FFFCF4]">Reel</span>
              )}
              <p className="min-w-0 truncate font-medium" title={title(mode.reel)}>&ldquo;{title(mode.reel)}&rdquo;</p>
            </div>
            <p className="text-sm">This removes the reel from the website. This cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={close} className={outline}>Cancel</button>
              <SubmitButton pendingText="Deleting..." className="rounded-full bg-red-800 px-5 py-2 text-xs uppercase tracking-widest text-white transition hover:bg-red-900 disabled:opacity-50">Delete reel</SubmitButton>
            </div>
          </ActionForm>
        )}
      </Modal>
    </div>
  );
}
