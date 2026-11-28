"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { salon } from "@/config/salon";

gsap.registerPlugin(ScrollTrigger);

// Section 1 of the homepage. Drop the files into public/videos/ (see docs/HERO-VIDEO.md).
// If the video is missing, the poster (or the plain night gradient) is shown and the section is one screen tall.
const VIDEO_SRC = "/videos/selected-work.mp4";
const POSTER_SRC = "/videos/selected-work-poster.jpg";

export default function VideoHero({ whatsappHref }: { whatsappHref: string }) {
  const root = useRef<HTMLElement>(null);
  const [videoOk, setVideoOk] = useState(true);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const video = el.querySelector<HTMLVideoElement>("video");
    if (!video) return;
    if (video.error || video.networkState === 3) {
      setVideoOk(false);
      return;
    }

    // Some mobile browsers only paint seeked frames after the video has played once. Muted, so allowed.
    const unlock = () => {
      video.play().then(() => video.pause()).catch(() => undefined);
    };
    video.addEventListener("loadeddata", unlock, { once: true });

    const mm = gsap.matchMedia();
    mm.add({ always: "(min-width: 0px)", reduce: "(prefers-reduced-motion: reduce)" }, (ctx) => {
      // Reduced motion: no scrubbing. A still first screen with the poster, headline and buttons.
      if (ctx.conditions?.reduce) return;

      const intro = el.querySelector<HTMLElement>("[data-intro]");
      const hint = el.querySelector<HTMLElement>("[data-hint]");

      // The video playhead follows scroll progress through the pinned section, with a little easing.
      // When scrolling stops the playhead settles and holds. Scrolling up rewinds.
      let target = 0;
      let current = 0;
      const tick = () => {
        if (!Number.isFinite(video.duration) || video.duration === 0) return;
        current += (target - current) * 0.18;
        if (Math.abs(target - current) < 0.0005) current = target;
        const t = Math.min(current * video.duration, video.duration - 0.05);
        if (!video.seeking && Math.abs(video.currentTime - t) > 0.016) video.currentTime = Math.max(0, t);
      };
      gsap.ticker.add(tick);
      video.pause();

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
      tl.to({}, { duration: 1 }, 0);
      if (intro) tl.to(intro, { autoAlpha: 0, y: -60, ease: "none", duration: 0.18 }, 0.1);
      if (hint) tl.to(hint, { opacity: 0, ease: "none", duration: 0.1 }, 0);

      return () => {
        gsap.ticker.remove(tick);
      };
    });

    return () => {
      video.removeEventListener("loadeddata", unlock);
      mm.revert();
    };
  }, [videoOk]);

  return (
    <section
      ref={root}
      aria-label="Welcome"
      className={`relative bg-night text-ivoria ${videoOk ? "h-[260vh] motion-reduce:h-screen" : "h-screen"}`}
    >
      <div className="sticky top-0 h-screen overflow-hidden bg-cover bg-center" style={{ backgroundImage: `url(${POSTER_SRC})` }}>
        {videoOk && (
          <video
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
        <div className="pointer-events-none absolute inset-0 bg-night/50" />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(ellipse at 50% 40%, rgba(74,53,91,0.55), transparent 70%)" }}
        />

        <div data-intro className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 pb-16 pt-28 text-center">
          <p className="eyebrow mb-6 text-mauve">
            {salon.name} &middot; {salon.address.city}
          </p>
          <h1 className="font-serif text-[clamp(3rem,9vw,8rem)] font-light leading-[0.95] [text-shadow:0_2px_30px_rgba(34,17,47,0.7)]">
            {salon.tagline}
            <br />
            <em className="font-normal text-petal">in {salon.address.city}</em>
          </h1>
          <p className="mt-8 max-w-md text-ivoria/85">
            Nail art and nail care. Choose your services, pick a time and reserve your slot online with a small deposit.
          </p>
          <div className="pointer-events-auto mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/book"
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
        </div>

        <p data-hint className="eyebrow absolute bottom-6 left-1/2 z-10 -translate-x-1/2 text-mauve">
          Scroll
        </p>
      </div>
    </section>
  );
}
