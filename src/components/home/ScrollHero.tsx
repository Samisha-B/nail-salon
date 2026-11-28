"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import MediaTile from "@/components/ui/MediaTile";
import type { WorkItem } from "@/data/work";

gsap.registerPlugin(ScrollTrigger);

// Asset slots. Drop the files into public/media/ (see docs/HERO-VIDEO.md). If the video is missing,
// the poster (or the plain night gradient) is shown instead.
const VIDEO_SRC = "/media/hero-scrub.mp4";
const POSTER_SRC = "/media/hero-poster.jpg";

// Start position (x in vw, y in vh), start depth z, rotation r, width w in vw, blur px.
// Exit: ex/ey are where the card ends up (far outside the screen), zEnd its final depth (must stay below
// the 1100px perspective), rEnd its final rotation, d how much of the scroll it uses (smaller = passes sooner).
const slots = [
  { x: -36, y: -22, z: -500, r: -7, w: 15, blur: 5, ex: -95, ey: -48, zEnd: 520, rEnd: -14, d: 1 },
  { x: 34, y: -26, z: -350, r: 6, w: 17, blur: 4, ex: 88, ey: -70, zEnd: 640, rEnd: 12, d: 0.92 },
  { x: -30, y: 24, z: -150, r: 5, w: 19, blur: 2, ex: -80, ey: 75, zEnd: 700, rEnd: 11, d: 0.8 },
  { x: 30, y: 22, z: -250, r: -5, w: 16, blur: 3, ex: 100, ey: 52, zEnd: 600, rEnd: -10, d: 1 },
  { x: -12, y: -34, z: -700, r: 3, w: 12, blur: 7, ex: -40, ey: -95, zEnd: 400, rEnd: 8, d: 1 },
  { x: 14, y: 34, z: -650, r: -4, w: 13, blur: 6, ex: 46, ey: 98, zEnd: 450, rEnd: -9, d: 1 },
  { x: -44, y: 2, z: 0, r: -4, w: 22, blur: 0, ex: -120, ey: -8, zEnd: 780, rEnd: -12, d: 0.7 },
  { x: 44, y: 4, z: 60, r: 5, w: 24, blur: 0, ex: 125, ey: 14, zEnd: 820, rEnd: 13, d: 0.75 },
];

type Props = { items: WorkItem[]; bookHref?: string; whatsappHref: string };

export default function ScrollHero({ items, bookHref = "/book", whatsappHref }: Props) {
  const root = useRef<HTMLElement>(null);
  const [videoOk, setVideoOk] = useState(true);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const video = el.querySelector<HTMLVideoElement>("video");
    if (video && (video.error || video.networkState === 3)) setVideoOk(false);

    const mm = gsap.matchMedia();
    mm.add({ reduce: "(prefers-reduced-motion: reduce)", small: "(max-width: 767px)" }, (ctx) => {
      const reduce = Boolean(ctx.conditions?.reduce);
      const small = Boolean(ctx.conditions?.small);
      const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-card]"));
      const floats = Array.from(el.querySelectorAll<HTMLElement>("[data-float]"));
      const headline = el.querySelector<HTMLElement>("[data-headline]");
      const hint = el.querySelector<HTMLElement>("[data-hint]");
      const cta = el.querySelector<HTMLElement>("[data-cta]");
      const keep = small ? 4 : slots.length;

      cards.forEach((card, i) => {
        const s = slots[i % slots.length];
        if (i >= keep) {
          gsap.set(card, { display: "none" });
          return;
        }
        gsap.set(card, {
          xPercent: -50,
          yPercent: -50,
          x: `${s.x}vw`,
          y: `${s.y}vh`,
          z: reduce ? 0 : s.z,
          rotation: s.r,
          filter: reduce || small ? "none" : `blur(${s.blur}px)`,
        });
      });

      // Reduced motion: no pinning, no scrubbing. A still poster scene with the headline.
      if (reduce) {
        el.style.height = "100vh";
        return () => {
          el.style.height = "";
        };
      }

      // The video playhead follows scroll progress through the pinned section, with a little easing.
      // When scrolling stops the playhead settles and holds. Scrolling up rewinds.
      let target = 0;
      let current = 0;
      const tick = () => {
        if (!video || !Number.isFinite(video.duration) || video.duration === 0) return;
        current += (target - current) * 0.18;
        if (Math.abs(target - current) < 0.0005) current = target;
        const t = Math.min(current * video.duration, video.duration - 0.05);
        if (!video.seeking && Math.abs(video.currentTime - t) > 0.016) video.currentTime = Math.max(0, t);
      };
      gsap.ticker.add(tick);
      video?.pause();

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.8,
          onUpdate: (self) => {
            target = self.progress;
          },
          onRefresh: (self) => {
            target = self.progress;
          },
        },
      });

      cards.forEach((card, i) => {
        if (i >= keep) return;
        const s = slots[i % slots.length];
        const z = small ? Math.min(s.zEnd, 520) : s.zEnd;
        tl.to(card, { x: `${s.ex}vw`, y: `${s.ey}vh`, z, rotation: s.rEnd, filter: "blur(0px)", ease: "none", duration: s.d }, 0);
        tl.to(card, { opacity: 0, ease: "none", duration: 0.05 }, Math.max(0, s.d - 0.05));
      });

      if (headline) tl.to(headline, { opacity: 0, scale: 1.1, ease: "none", duration: 0.25 }, 0.7);
      if (cta) tl.to(cta, { autoAlpha: 0, ease: "none", duration: 0.1 }, 0.3);
      if (hint) tl.to(hint, { opacity: 0, ease: "none", duration: 0.1 }, 0);

      if (!small) {
        floats.forEach((f, i) => {
          gsap.to(f, { y: "+=10", duration: 3 + i * 0.35, repeat: -1, yoyo: true, ease: "sine.inOut" });
        });
      }

      return () => {
        gsap.ticker.remove(tick);
      };
    });

    return () => mm.revert();
  }, [items]);

  return (
    <section
      ref={root}
      aria-label="Selected work"
      className={`relative bg-night text-ivoria ${items.length ? "h-[320vh] md:h-[450vh]" : "h-screen"}`}
    >
      <div
        className="sticky top-0 h-screen overflow-hidden bg-cover bg-center"
        style={{ perspective: "1100px", backgroundImage: `url(${POSTER_SRC})` }}
      >
        {videoOk && (
          <video
            data-video
            className="absolute inset-0 h-full w-full object-cover motion-reduce:hidden"
            src={VIDEO_SRC}
            poster={POSTER_SRC}
            muted
            playsInline
            preload="auto"
            aria-hidden="true"
            tabIndex={-1}
            onError={() => setVideoOk(false)}
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-night/55" />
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
              className="pointer-events-none absolute left-1/2 top-1/2 will-change-transform"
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
          <h1 className="font-serif text-[clamp(3rem,9vw,8rem)] font-light leading-[0.95] text-ivoria [text-shadow:0_2px_30px_rgba(34,17,47,0.7)]">
            Art you can <em className="font-normal text-petal">wear</em>,
            <br />
            one nail at a time.
          </h1>
          <p className="eyebrow mt-8 text-mauve/90">Jia&apos;s Nailroom &middot; Amritsar</p>
        </div>

        <div data-cta className="absolute inset-x-0 bottom-[17vh] z-40 flex flex-wrap items-center justify-center gap-3 px-6">
          <Link
            href={bookHref}
            className="rounded-full bg-petal px-9 py-4 text-xs uppercase tracking-[0.25em] text-night transition hover:bg-ivoria focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ivoria active:scale-95"
          >
            Book an Appointment
          </Link>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-ivoria/60 px-7 py-4 text-xs uppercase tracking-[0.25em] text-ivoria transition hover:bg-ivoria hover:text-night focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ivoria active:scale-95"
          >
            Book on WhatsApp
          </a>
        </div>

        {items.length > 0 && (
          <p data-hint className="eyebrow absolute bottom-6 left-1/2 z-30 -translate-x-1/2 text-mauve">
            Keep scrolling
          </p>
        )}
      </div>
    </section>
  );
}
