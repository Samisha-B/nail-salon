"use client";

import { useState } from "react";

// The Jia's Nailroom logo, used everywhere (public navbar, admin sidebar, admin mobile header).
//
// To use your own logo, put transparent PNG files in public/images/ :
//   logo.png        the logo as it looks on a LIGHT (ivoria) background, with a dark Velvet Plum J
//   logo-light.png  (optional) a light version for DARK backgrounds such as the navbar and the admin sidebar
// If logo-light.png is missing, logo.png is turned into a plain white silhouette on dark backgrounds.
// If logo.png is missing too, the built-in vector mark below is shown instead.
//
// tone="dark": the logo sits on a dark background. tone="light": it sits on an ivoria background.
const PETALS = [-64, -32, 0, 32, 64];

export default function BrandMark({ tone = "light", className = "h-8 w-8", title }: { tone?: "light" | "dark"; className?: string; title?: string }) {
  const sources = tone === "dark" ? ["/images/logo-light.png", "/images/logo.png"] : ["/images/logo.png"];
  const [i, setI] = useState(0);

  if (i < sources.length) {
    const heightOnly = className.split(" ").filter((c) => !c.startsWith("w-")).join(" ");
    const silhouette = tone === "dark" && i === 1 ? " brightness-0 invert" : "";
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={sources[i]}
        alt={title ?? ""}
        aria-hidden={title ? undefined : true}
        className={`${heightOnly} w-auto max-w-[11rem] object-contain${silhouette}`}
        onError={() => setI((n) => n + 1)}
      />
    );
  }

  const stem = tone === "dark" ? "#FFFCF4" : "#4A355B";
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {PETALS.map((a) => (
        <ellipse key={a} cx="35" cy="22" rx="8" ry="3.4" transform={`rotate(${a} 27 22)`} fill="#BFA2DC" stroke="#C8A96A" strokeWidth="0.5" />
      ))}
      <path d="M22 5V29C22 37.5 17.5 42.5 11.5 42.5C8 42.5 5.5 40.5 5.5 37.5" stroke={stem} strokeWidth="5.5" strokeLinecap="round" />
      <path d="M25.6 8V29C25.6 38 20 44.5 11.5 45.5" stroke="#C8A96A" strokeWidth="0.7" strokeLinecap="round" />
      <circle cx="27" cy="22" r="2.6" fill="#FFFCF4" stroke="#C8A96A" strokeWidth="0.7" />
    </svg>
  );
}
