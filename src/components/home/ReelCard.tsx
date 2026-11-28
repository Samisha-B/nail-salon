"use client";

import { useEffect, useRef } from "react";
import type { Reel } from "@/data/reels";

// Card backgrounds use only the brand palette (Petal Moon, Dusty Mauve, Velvet Plum).
const tones = [
  "linear-gradient(170deg,#BFA2DC,#4A355B)",
  "linear-gradient(170deg,#C9A8B8,#4A355B)",
  "linear-gradient(170deg,#9A7FBA,#4A355B)",
];

type Props = { reel: Reel; index: number; isActive: boolean; playing: boolean };

export default function ReelCard({ reel, index, isActive, playing }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const shouldPlay = isActive && playing;
  const linkOnly = Boolean(reel.href && !reel.src);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (shouldPlay) v.play().catch(() => {});
    else v.pause();
  }, [shouldPlay]);

  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-[1.6rem] bg-plum ring-1 ring-gold/50 shadow-[0_30px_60px_-25px_rgba(74,53,91,0.55)]"
      style={{ background: tones[index % tones.length] }}
    >
      {reel.poster && !reel.src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={reel.poster} alt={reel.caption || "Client reel"} draggable={false} className="absolute inset-0 h-full w-full object-cover" />
      )}
      {reel.src && (
        <video
          ref={video}
          src={reel.src}
          poster={reel.poster}
          muted
          loop
          playsInline
          preload="metadata"
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}

      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4 text-ivoria">
        <span className="font-serif text-lg italic">Reels</span>
        <span className="h-1.5 w-1.5 rounded-full bg-gold" />
      </div>

      {!shouldPlay && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-plum/55 backdrop-blur-md ring-1 ring-ivoria/60">
            <svg viewBox="0 0 24 24" className="ml-1 h-7 w-7 fill-ivoria" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
          {linkOnly && <span className="eyebrow rounded-full bg-plum/60 px-3 py-1 text-[0.6rem] text-ivoria">Opens Instagram</span>}
        </div>
      )}

      {(reel.handle || reel.caption) && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-plum/85 to-transparent p-4 pt-14 text-ivoria">
          {reel.handle && (
            <div className="flex items-center gap-2">
              <span className="h-7 w-7 rounded-full bg-petal ring-1 ring-gold/60" />
              <span className="text-sm font-medium">{reel.handle}</span>
            </div>
          )}
          {reel.caption && <p className="mt-2 text-xs opacity-90">{reel.caption}</p>}
        </div>
      )}
    </div>
  );
}
