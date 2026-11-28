"use client";

import { useCallback, useRef, useState } from "react";

type Item = { id: number; url: string; alt: string };

const VISIBLE = 3;

// Curved 3D carousel. The centre card is largest and faces forward; neighbours shrink, tilt and drop along a
// shallow arc. Photos are shown whole (object-contain) so no nail art is cropped.
export default function GalleryCarousel({ items }: { items: Item[] }) {
  const n = items.length;
  const [active, setActive] = useState(0);
  const down = useRef<{ x: number; y: number } | null>(null);
  const moved = useRef(false);

  const go = useCallback((d: number) => setActive((a) => (n === 0 ? 0 : (a + d + n) % n)), [n]);

  if (n === 0) return null;

  const rel = (i: number) => {
    let d = i - active;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    return d;
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(n - 1);
    }
  };

  const btn =
    "flex h-12 w-12 items-center justify-center rounded-full border border-gold/60 text-plum transition hover:bg-plum hover:text-ivoria focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum active:scale-95 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Gallery"
      tabIndex={0}
      onKeyDown={onKey}
      className="mt-10 rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-petal"
    >
      <div
        className="relative h-[460px] touch-pan-y select-none overflow-hidden [--step:46vw] sm:h-[540px] md:[--step:250px]"
        style={{ perspective: "1400px" }}
        onPointerDown={(e) => {
          down.current = { x: e.clientX, y: e.clientY };
          moved.current = false;
        }}
        onPointerMove={(e) => {
          if (down.current && Math.abs(e.clientX - down.current.x) > 10) moved.current = true;
        }}
        onPointerUp={(e) => {
          const s = down.current;
          down.current = null;
          if (!s) return;
          const dx = e.clientX - s.x;
          const dy = e.clientY - s.y;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
        }}
        onPointerCancel={() => {
          down.current = null;
        }}
      >
        {items.map((it, i) => {
          const d = rel(i);
          const a = Math.abs(d);
          if (a > VISIBLE) return null;
          const scale = 1 - a * 0.13;
          const y = a * a * 14;
          const z = -a * 70;
          const ry = -d * 14;
          const opacity = a >= VISIBLE ? 0 : 1 - a * 0.14;
          return (
            <button
              key={it.id}
              type="button"
              tabIndex={-1}
              aria-label={a === 0 ? `${it.alt || "Photo"} (selected)` : `Show ${it.alt || "photo"}`}
              aria-current={a === 0}
              onClick={() => {
                if (!moved.current) setActive(i);
              }}
              className="absolute left-1/2 top-1/2 block aspect-[4/5] w-[62vw] max-w-[340px] overflow-hidden rounded-2xl border border-gold/40 bg-night/10 shadow-2xl shadow-plum/30 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,0.8,0.2,1)] motion-reduce:transition-none sm:w-[300px]"
              style={{
                transform: `translate3d(calc(-50% + var(--step) * ${d}), calc(-50% + ${y}px), ${z}px) rotateY(${ry}deg) scale(${scale})`,
                opacity,
                zIndex: 10 - a,
                pointerEvents: a === 0 ? "none" : "auto",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={it.url}
                alt={a === 0 ? it.alt : ""}
                loading={a <= 1 ? "eager" : "lazy"}
                draggable={false}
                className="h-full w-full object-contain"
              />
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-center gap-6">
        <button type="button" onClick={() => go(-1)} aria-label="Previous photo" disabled={n < 2} className={btn}>
          <span aria-hidden="true">&larr;</span>
        </button>
        <p aria-live="polite" className="min-w-[5rem] text-center text-sm text-plum/70">
          {active + 1} / {n}
        </p>
        <button type="button" onClick={() => go(1)} aria-label="Next photo" disabled={n < 2} className={btn}>
          <span aria-hidden="true">&rarr;</span>
        </button>
      </div>
      {items[active]?.alt && <p className="mt-3 text-center text-sm text-plum/60">{items[active].alt}</p>}
    </div>
  );
}
