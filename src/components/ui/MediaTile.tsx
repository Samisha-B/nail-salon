"use client";

import { useState } from "react";

const tones = [
  "linear-gradient(160deg,#BFA2DC,#8d6fb0)",
  "linear-gradient(160deg,#C9A8B8,#8f6a82)",
  "linear-gradient(160deg,#5b4370,#2a1b38)",
  "linear-gradient(160deg,#e9dcef,#BFA2DC)",
];

type Props = { src?: string; label: string; category?: string; index?: number };

export default function MediaTile({ src, label, category, index = 0 }: Props) {
  const [failed, setFailed] = useState(false);
  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-[1.1rem] ring-1 ring-gold/40 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.55)]"
      style={{ background: tones[index % tones.length] }}
    >
      {src && !failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={label}
          loading="lazy"
          draggable={false}
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/45 to-transparent p-3 pt-10 text-ivoria">
        {category && <p className="eyebrow text-[0.55rem] opacity-80">{category}</p>}
        <p className="font-serif text-lg italic leading-tight">{label}</p>
      </div>
    </div>
  );
}
