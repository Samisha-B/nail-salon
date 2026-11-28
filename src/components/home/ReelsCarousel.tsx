"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import gsap from "gsap";
import type { Reel } from "@/data/reels";
import ReelCard from "./ReelCard";

gsap.registerPlugin(ScrollTrigger);

const spacingFor = (w: number) => (w < 640 ? 150 : w < 1024 ? 230 : 300);
const mod = (a: number, n: number) => ((a % n) + n) % n;
// Shortest signed distance around the ring, so the last reel sits right next to the first: no gap at either end.
const wrap = (d: number, n: number) => mod(d + n / 2, n) - n / 2;

export default function ReelsCarousel({ reels }: { reels: Reel[] }) {
  const n = reels.length;
  const section = useRef<HTMLElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const scrollP = useRef(0);
  const drag = useRef(0);
  const pos = useRef(0);
  const info = useRef({ down: false, startX: 0, startDrag: 0, moved: 0, idx: -1 });
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (n === 0) return;
    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(isReduced);

    const layout = (p: number) => {
      const w = window.innerWidth;
      const spacing = spacingFor(w);
      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        const d = wrap(i - p, n);
        const ad = Math.abs(d);
        const x = d * spacing;
        const y = d * d * (w < 640 ? 14 : 24);
        const rot = d * (w < 640 ? 6 : 8);
        const scale = Math.max(0.55, 1 - ad * 0.14);
        const op = ad > 3.2 ? 0 : 1 - Math.max(0, ad - 1) * 0.22;
        el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${rot}deg) scale(${scale})`;
        el.style.opacity = String(Math.max(0, op));
        el.style.zIndex = String(100 - Math.round(ad * 10));
        el.style.filter = ad > 1.6 ? `blur(${Math.min(2, (ad - 1.6) * 1.5)}px)` : "none";
      });
    };

    // The position runs around a ring: one full lap of scrolling shows every reel once and returns to the first.
    let raf = 0;
    const tick = () => {
      const target = scrollP.current * n + drag.current;
      pos.current += (target - pos.current) * 0.12;
      if (Math.abs(target - pos.current) < 0.0005) pos.current = target;
      layout(pos.current);
      const a = mod(Math.round(pos.current), n);
      setActive((prev) => (prev === a ? prev : a));
      raf = requestAnimationFrame(tick);
    };
    tick();

    const st =
      !isReduced && section.current
        ? ScrollTrigger.create({
            trigger: section.current,
            start: "top top",
            end: "bottom bottom",
            onUpdate: (s) => {
              scrollP.current = s.progress;
            },
          })
        : undefined;

    return () => {
      cancelAnimationFrame(raf);
      st?.kill();
    };
  }, [n]);

  const total = () => scrollP.current * n + drag.current;
  const snap = () => {
    drag.current = Math.round(total()) - scrollP.current * n;
  };
  const goTo = (target: number) => {
    drag.current += target - total();
    setPlaying(false);
  };
  const activate = () => {
    const r = reels[mod(Math.round(pos.current), n)];
    if (r && r.href && !r.src) window.open(r.href, "_blank", "noopener,noreferrer");
    else setPlaying((p) => !p);
  };

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const card = (e.target as HTMLElement).closest("[data-reel]");
    info.current = {
      down: true,
      startX: e.clientX,
      startDrag: drag.current,
      moved: 0,
      idx: card ? Number(card.getAttribute("data-reel")) : -1,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const i = info.current;
    if (!i.down) return;
    const dx = e.clientX - i.startX;
    i.moved = Math.max(i.moved, Math.abs(dx));
    drag.current = i.startDrag - dx / spacingFor(window.innerWidth);
  };
  const onUp = () => {
    const i = info.current;
    if (!i.down) return;
    i.down = false;
    if (i.moved < 6) {
      drag.current = i.startDrag;
      if (i.idx === mod(Math.round(pos.current), n)) activate();
      else if (i.idx >= 0) goTo(Math.round(total()) + Math.round(wrap(i.idx - total(), n)));
    } else {
      snap();
      setPlaying(false);
    }
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") goTo(Math.round(total()) + 1);
    if (e.key === "ArrowLeft") goTo(Math.round(total()) - 1);
    if (e.key === " " || e.key === "Enter") activate();
  };

  if (n === 0) return null;

  return (
    <section ref={section} className="relative bg-ivoria" style={{ height: reduced ? "auto" : `${Math.max(300, n * 50)}vh` }}>
      <div className={`${reduced ? "min-h-screen py-24" : "sticky top-0 h-screen"} flex flex-col items-center justify-center overflow-hidden pt-20`}>
        <div className="mb-4 text-center">
          <p className="eyebrow mb-4 text-plum/70">Client love</p>
          <h2 className="font-serif text-[clamp(2.2rem,6vw,4.5rem)] font-light uppercase tracking-wide text-plum">
            Love, <em className="normal-case text-orchid">in every detail.</em>
          </h2>
          <div className="gold-line mx-auto mt-5 w-40" />
          <p className="mt-4 text-sm text-plum/75">Real moments. Real clients. Beautiful nails.</p>
        </div>

        <div
          role="group"
          aria-label="Client reels carousel. Use left and right arrow keys."
          tabIndex={0}
          onKeyDown={onKey}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          className="relative w-full cursor-grab select-none outline-none active:cursor-grabbing"
          style={{ height: "min(62vh, 560px)", touchAction: "pan-y", ["--reel-w" as string]: "clamp(150px, 20vw, 250px)" }}
        >
          {reels.map((r, i) => (
            <div
              key={r.id}
              data-reel={i}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className="absolute left-1/2 top-1/2 will-change-transform"
              style={{
                width: "var(--reel-w)",
                aspectRatio: "9 / 16",
                marginLeft: "calc(var(--reel-w) / -2)",
                marginTop: "calc(var(--reel-w) * -0.889)",
              }}
            >
              <ReelCard reel={r} index={i} isActive={active === i} playing={playing} />
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-4">
          <button
            type="button"
            aria-label="Previous reel"
            onClick={() => goTo(Math.round(total()) - 1)}
            className="h-10 w-10 rounded-full border border-plum/40 text-plum transition hover:bg-plum hover:text-ivoria"
          >
            &larr;
          </button>
          <span className="eyebrow text-plum/70">
            {active + 1} / {n}
          </span>
          <button
            type="button"
            aria-label="Next reel"
            onClick={() => goTo(Math.round(total()) + 1)}
            className="h-10 w-10 rounded-full border border-plum/40 text-plum transition hover:bg-plum hover:text-ivoria"
          >
            &rarr;
          </button>
        </div>
      </div>
    </section>
  );
}
