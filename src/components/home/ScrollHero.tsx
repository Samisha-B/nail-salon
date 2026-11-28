"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import MediaTile from "@/components/ui/MediaTile";
import type { WorkItem } from "@/data/work";

gsap.registerPlugin(ScrollTrigger);

// x in vw, y in vh, z depth, r rotation, w width in vw, blur px
const slots = [
  { x: -36, y: -22, z: -500, r: -7, w: 15, blur: 5 },
  { x: 34, y: -26, z: -350, r: 6, w: 17, blur: 4 },
  { x: -30, y: 24, z: -150, r: 5, w: 19, blur: 2 },
  { x: 30, y: 22, z: -250, r: -5, w: 16, blur: 3 },
  { x: -12, y: -34, z: -700, r: 3, w: 12, blur: 7 },
  { x: 14, y: 34, z: -650, r: -4, w: 13, blur: 6 },
  { x: -44, y: 2, z: 0, r: -4, w: 22, blur: 0 },
  { x: 44, y: 4, z: 60, r: 5, w: 24, blur: 0 },
];

export default function ScrollHero({ items }: { items: WorkItem[] }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const mm = gsap.matchMedia();

    mm.add(
      { motion: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" },
      (ctx) => {
        const reduce = Boolean(ctx.conditions?.reduce);
        const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-card]"));
        const floats = Array.from(el.querySelectorAll<HTMLElement>("[data-float]"));
        const headline = el.querySelector<HTMLElement>("[data-headline]");
        const hint = el.querySelector<HTMLElement>("[data-hint]");

        cards.forEach((card, i) => {
          const s = slots[i % slots.length];
          gsap.set(card, {
            xPercent: -50,
            yPercent: -50,
            x: `${s.x}vw`,
            y: `${s.y}vh`,
            z: reduce ? 0 : s.z,
            rotation: s.r,
            filter: reduce ? "none" : `blur(${s.blur}px)`,
          });
        });

        if (reduce) {
          el.style.height = "100vh";
          return;
        }

        const tl = gsap.timeline({
          scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.8 },
        });

        cards.forEach((card, i) => {
          const s = slots[i % slots.length];
          tl.to(
            card,
            { x: `${s.x * 2.2}vw`, y: `${s.y * 2.2}vh`, z: s.z + 950, rotation: s.r * 1.6, filter: "blur(0px)", ease: "none", duration: 1 },
            0
          );
          tl.to(card, { opacity: 0, ease: "none", duration: 0.18 }, 0.82);
        });

        if (headline) tl.to(headline, { opacity: 0, scale: 1.12, filter: "blur(8px)", ease: "none", duration: 0.3 }, 0.55);
        if (hint) tl.to(hint, { opacity: 0, ease: "none", duration: 0.1 }, 0);

        floats.forEach((f, i) => {
          gsap.to(f, { y: "+=10", duration: 3 + i * 0.35, repeat: -1, yoyo: true, ease: "sine.inOut" });
        });
      }
    );

    return () => mm.revert();
  }, [items]);

  return (
    <section ref={root} className="relative bg-night text-ivoria" style={{ height: items.length ? "450vh" : "100vh" }}>
      <div className="sticky top-0 h-screen overflow-hidden" style={{ perspective: "1100px" }}>
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(ellipse at center, rgba(74,53,91,0.55), transparent 65%)" }}
        />

        {items.slice(0, slots.length).map((w, i) => {
          const s = slots[i];
          return (
            <div
              key={w.id}
              data-card
              className="absolute left-1/2 top-1/2 will-change-transform"
              style={{ width: `clamp(96px, ${s.w}vw, 320px)`, aspectRatio: "4 / 5", zIndex: s.z > -100 ? 20 : 0 }}
            >
              <div data-float className="h-full w-full">
                <MediaTile src={w.src} label={w.label} category={w.category} index={i} />
              </div>
            </div>
          );
        })}

        <div data-headline className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
          <p className="eyebrow mb-6 text-mauve">Selected work</p>
          <h1 className="font-serif text-[clamp(3rem,9vw,8rem)] font-light leading-[0.95] text-ivoria">
            Art you can <em className="font-normal text-petal">wear</em>,
            <br />
            one nail at a time.
          </h1>
          <p className="eyebrow mt-8 text-mauve/80">Jia&apos;s Nailroom &middot; Amritsar</p>
        </div>

        {items.length > 0 && (
          <p data-hint className="eyebrow absolute bottom-8 left-1/2 z-30 -translate-x-1/2 text-mauve">
            Keep scrolling
          </p>
        )}
      </div>
    </section>
  );
}
