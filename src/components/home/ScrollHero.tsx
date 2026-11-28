"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import MediaTile from "@/components/ui/MediaTile";
import type { WorkItem } from "@/data/work";

gsap.registerPlugin(ScrollTrigger);

// Asset slots. Drop the files into public/videos/ (see docs/HERO-VIDEO.md). If the video is missing,
// the poster (or the plain night gradient) is shown instead.
const VIDEO_SRC = "/videos/selected-work.mp4";
const POSTER_SRC = "/videos/selected-work-poster.jpg";

const PERSPECTIVE = 1100;

// Each card sits at a fixed spot (x in vw, y in vh from the centre) and travels only along the depth axis,
// from z (far away) to zEnd (almost at the camera). Perspective does the rest: the closer a card gets, the
// bigger it grows and the further it is pushed out from the centre, so it sweeps past the viewer like
// walking forward through the space. r/rEnd tilt, w is the width in vw, blur clears as the card nears.
// at/d: when the card starts and how much of the scroll it uses, so cards move at different speeds.
const slots = [
  { x: -34, y: -8, z: -600, zEnd: 780, r: -4, rEnd: -7, w: 17, blur: 5, at: 0, d: 1 },
  { x: 36, y: 12, z: -450, zEnd: 800, r: 5, rEnd: 8, w: 19, blur: 4, at: 0, d: 0.95 },
  { x: -22, y: 26, z: -900, zEnd: 880, r: 3, rEnd: 5, w: 13, blur: 7, at: 0.05, d: 0.95 },
  { x: 24, y: -28, z: -800, zEnd: 900, r: -3, rEnd: -6, w: 14, blur: 6, at: 0.1, d: 0.9 },
  { x: -42, y: 20, z: -300, zEnd: 600, r: 6, rEnd: 10, w: 20, blur: 3, at: 0, d: 0.8 },
  { x: 44, y: -14, z: -200, zEnd: 560, r: -6, rEnd: -9, w: 21, blur: 2, at: 0, d: 0.75 },
  { x: -8, y: -36, z: -1000, zEnd: 900, r: 2, rEnd: 4, w: 12, blur: 8, at: 0.2, d: 0.8 },
  { x: 10, y: 38, z: -950, zEnd: 900, r: -2, rEnd: -4, w: 12, blur: 8, at: 0.25, d: 0.75 },
];

export default function ScrollHero({ items }: { items: WorkItem[] }) {
  const root = useRef<HTMLElement>(null);
  const [videoOk, setVideoOk] = useState(true);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const video = el.querySelector<HTMLVideoElement>("video");
    if (video && (video.error || video.networkState === 3)) setVideoOk(false);

    // Some mobile browsers only paint seeked frames after the video has played once. Muted, so allowed.
    const unlock = () => {
      if (!video) return;
      video.play().then(() => video.pause()).catch(() => undefined);
    };
    video?.addEventListener("loadeddata", unlock, { once: true });

    // GSAP only runs the callback when at least one query matches, so "always" must be a real query.
    const mm = gsap.matchMedia();
    mm.add(
      { always: "(min-width: 0px)", reduce: "(prefers-reduced-motion: reduce)", small: "(max-width: 767px)" },
      (ctx) => {
        const reduce = Boolean(ctx.conditions?.reduce);
        const small = Boolean(ctx.conditions?.small);
        const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-card]"));
        const floats = Array.from(el.querySelectorAll<HTMLElement>("[data-float]"));
        const hint = el.querySelector<HTMLElement>("[data-hint]");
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

        // Reduced motion: no pinning, no scrubbing. A still composition with the headline.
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

        // Only z (depth), tilt and blur are animated. x and y stay put, so cards come straight at the viewer.
        tl.to({}, { duration: 1 }, 0);
        cards.forEach((card, i) => {
          if (i >= keep) return;
          const s = slots[i % slots.length];
          const z = Math.min(s.zEnd, small ? 700 : s.zEnd);
          const end = s.at + s.d;
          tl.to(card, { z, rotation: s.rEnd, filter: "blur(0px)", ease: "power1.in", duration: s.d }, s.at);
          tl.to(card, { opacity: 0, ease: "none", duration: 0.06 }, Math.max(s.at, end - 0.06));
        });
        if (hint) tl.to(hint, { opacity: 0, ease: "none", duration: 0.1 }, 0);

        if (!small) {
          floats.forEach((f, i) => {
            gsap.to(f, { y: "+=8", duration: 3 + i * 0.35, repeat: -1, yoyo: true, ease: "sine.inOut" });
          });
        }

        return () => {
          gsap.ticker.remove(tick);
        };
      }
    );

    return () => {
      video?.removeEventListener("loadeddata", unlock);
      mm.revert();
    };
  }, [items]);

  return (
    <section
      ref={root}
      aria-label="Selected work"
      className={`relative bg-night text-ivoria ${items.length ? "h-[320vh] md:h-[450vh]" : "h-screen"}`}
    >
      <div
        className="sticky top-0 h-screen overflow-hidden bg-cover bg-center"
        style={{ perspective: `${PERSPECTIVE}px`, perspectiveOrigin: "50% 50%", backgroundImage: `url(${POSTER_SRC})` }}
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

        <div data-headline className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center">
          <p className="eyebrow mb-6 text-mauve">Selected work</p>
          <h2 className="font-serif text-[clamp(3rem,9vw,8rem)] font-light leading-[0.95] text-ivoria [text-shadow:0_2px_30px_rgba(34,17,47,0.7)]">
            Art you can <em className="font-normal text-petal">wear</em>,
            <br />
            one nail at a time.
          </h2>
          <p className="eyebrow mt-8 text-mauve/90">Jia&apos;s Nailroom &middot; Amritsar</p>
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
