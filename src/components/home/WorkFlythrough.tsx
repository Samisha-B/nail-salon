"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import MediaTile from "@/components/ui/MediaTile";
import type { WorkItem } from "@/data/work";

gsap.registerPlugin(ScrollTrigger);

// A camera walks forward through a gallery. The photographs hang in a fixed 3D space, left and right of a clear centre
// aisle. Scrolling moves the whole space toward the viewer (one translateZ on the world), so every photograph grows
// naturally, sweeps past the camera on its own side and leaves the screen, while photographs further ahead come into
// view. Nothing slides sideways on its own and nothing is blurred: photographs are sharp as soon as they appear.

const PERSPECTIVE = 1000; // px between the camera and the z = 0 plane
const FADE_IN_Z = -2200; // a photograph starts to appear once it is this far in front of the camera plane
const EXIT_Z = 650; // and has fully gone by here (it is already outside the screen by then)

// x / y: position from the centre in vw / vh. z: depth in the world (negative = further ahead). w / wSm: width in vw
// on desktop / phone. ry / rz: subtle rotation in degrees (photographs turn slightly toward the centre aisle).
const slots = [
  { x: -33, y: -6, z: -200, w: 20, wSm: 38, ry: 9, rz: -1 },
  { x: 33, y: 8, z: -520, w: 19, wSm: 36, ry: -9, rz: 1 },
  { x: -34, y: 15, z: -1000, w: 20, wSm: 38, ry: 9, rz: 1.5 },
  { x: 32, y: -13, z: -1350, w: 19, wSm: 36, ry: -9, rz: -1.5 },
  { x: -31, y: -11, z: -1850, w: 20, wSm: 38, ry: 8, rz: -1 },
  { x: 34, y: 11, z: -2150, w: 19, wSm: 36, ry: -8, rz: 1 },
  { x: -33, y: 9, z: -2650, w: 20, wSm: 38, ry: 8, rz: 1 },
  { x: 31, y: -8, z: -2950, w: 19, wSm: 36, ry: -8, rz: -1 },
];

// Section 2 of the homepage.
export default function WorkFlythrough({ items }: { items: WorkItem[] }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;

    // GSAP only runs the callback when at least one query matches, so "always" must be a real query.
    const mm = gsap.matchMedia();
    mm.add(
      { always: "(min-width: 0px)", reduce: "(prefers-reduced-motion: reduce)", small: "(max-width: 767px)" },
      (ctx) => {
        const reduce = Boolean(ctx.conditions?.reduce);
        const small = Boolean(ctx.conditions?.small);
        const world = el.querySelector<HTMLElement>("[data-world]");
        const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-card]"));
        const hint = el.querySelector<HTMLElement>("[data-hint]");
        if (!world) return;

        const keep = Math.min(cards.length, small ? 6 : slots.length);
        const used = cards.slice(0, keep);

        cards.forEach((card, i) => {
          if (i >= keep) {
            gsap.set(card, { display: "none" });
            return;
          }
          const s = slots[i % slots.length];
          // On phones the aisle is narrow, so photographs sit above and below the headline instead of beside it.
          const y = small ? (s.y >= 0 ? 1 : -1) * (24 + Math.abs(s.y)) : s.y;
          gsap.set(card, {
            xPercent: -50,
            yPercent: -50,
            x: `${small ? s.x * 0.7 : s.x}vw`,
            y: `${y}vh`,
            z: reduce ? s.z * 0.15 : s.z,
            rotationY: s.ry,
            rotationZ: s.rz,
            ...(small ? { width: `${s.wSm}vw` } : {}),
          });
        });

        // Reduced motion: a still composition with the headline, no scrubbing.
        if (reduce) return;

        const zFar = Math.min(...used.map((_, i) => slots[i % slots.length].z));
        const travel = -zFar + EXIT_Z + 200; // how far the world moves so that even the furthest photograph passes the camera
        el.style.height = `${100 + (travel / 1000) * 80}vh`;

        gsap.set(world, { z: 0 });
        const tl = gsap.timeline({
          scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true },
        });

        // The camera move: the one dominant effect.
        tl.to(world, { z: travel, ease: "none", duration: 1 }, 0);

        // Photographs far ahead appear as they come into range; all photographs leave once past the camera.
        used.forEach((card, i) => {
          const s = slots[i % slots.length];
          const pIn = (FADE_IN_Z - s.z) / travel;
          const pOut = (EXIT_Z - s.z) / travel;
          if (pIn > 0) {
            gsap.set(card, { opacity: 0 });
            tl.to(card, { opacity: 1, ease: "none", duration: 0.04 }, Math.max(0, pIn - 0.04));
          }
          tl.to(card, { opacity: 0, ease: "none", duration: 0.04 }, Math.min(0.96, pOut));
        });
        if (hint) tl.to(hint, { opacity: 0, ease: "none", duration: 0.05 }, 0);

        return () => {
          el.style.height = "";
        };
      }
    );

    return () => mm.revert();
  }, [items]);

  if (items.length === 0) return null;

  return (
    <section ref={root} aria-label="Selected work" className="relative h-[450vh] bg-plum text-ivoria motion-reduce:h-screen">
      <div className="sticky top-0 h-screen overflow-hidden" style={{ perspective: `${PERSPECTIVE}px`, perspectiveOrigin: "50% 50%" }}>
        {/* Background: Velvet Plum with tonal depth, soft Petal Moon and Dusty Mauve glows at the edges, and fine gold lines that frame the gallery aisle. */}
        <div aria-hidden="true" className="absolute inset-0" style={{ background: "radial-gradient(ellipse 75% 65% at 50% 48%, #57416b 0%, #4a355b 52%, #3c2b4a 100%)" }} />
        <div aria-hidden="true" className="absolute inset-0" style={{ background: "radial-gradient(circle at 6% 24%, rgba(191,162,220,0.28), transparent 36%), radial-gradient(circle at 95% 84%, rgba(201,168,184,0.22), transparent 36%)" }} />
        <svg aria-hidden="true" className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" stroke="#C8A96A" strokeOpacity="0.22">
          <path d="M0 0L50 50M100 0L50 50M0 100L50 50M100 100L50 50" vectorEffect="non-scaling-stroke" strokeWidth="1" />
          <rect x="16" y="20" width="68" height="60" vectorEffect="non-scaling-stroke" strokeWidth="1" />
          <rect x="32" y="36" width="36" height="28" vectorEffect="non-scaling-stroke" strokeWidth="1" />
        </svg>
        <div aria-hidden="true" className="absolute inset-0" style={{ background: "radial-gradient(ellipse 46% 30% at 50% 50%, rgba(60,43,74,0.7), transparent 72%)" }} />

        <div data-world className="absolute inset-0 [transform-style:preserve-3d]">
          {items.slice(0, slots.length).map((w, i) => {
            const s = slots[i];
            return (
              <div
                key={w.id}
                data-card
                className="pointer-events-none absolute left-1/2 top-1/2 will-change-transform"
                style={{ width: `clamp(110px, ${s.w}vw, 340px)`, aspectRatio: "4 / 5" }}
              >
                <MediaTile src={w.src} label={w.label} category={w.category} index={i} />
              </div>
            );
          })}
        </div>

        <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center">
          <p className="eyebrow mb-6 text-mauve">Selected work</p>
          <h2 className="display-title text-ivoria [text-shadow:0_2px_30px_rgba(60,43,74,0.8)]">
            Art you can <em className="font-normal text-petal">wear</em>,
            <br />
            one nail at a time.
          </h2>
          <div className="gold-line mt-8 w-40" />
          <p className="eyebrow mt-6 text-mauve">Jia&apos;s Nailroom &middot; Amritsar</p>
        </div>

        <p data-hint className="eyebrow absolute bottom-6 left-1/2 z-30 -translate-x-1/2 text-mauve">
          Keep scrolling
        </p>
      </div>
    </section>
  );
}
