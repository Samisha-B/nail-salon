"use client";

import { useEffect, useRef, useState } from "react";

const SRC = "/images/owner-portrait.jpg";

// Shows the owner's photo from public/images/owner-portrait.jpg, or a clear placeholder until it exists.
export default function OwnerPortrait({ name }: { name: string }) {
  const [ok, setOk] = useState(true);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setOk(false);
  }, []);

  return (
    <figure className="relative aspect-[3/4] w-full overflow-hidden rounded-3xl border border-gold/40 bg-gradient-to-br from-plum to-night">
      {ok ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={ref} src={SRC} alt={`Portrait of ${name}`} onError={() => setOk(false)} className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-ivoria/80">
          <p className="eyebrow text-mauve">Owner portrait</p>
          <p className="mt-3 font-serif text-2xl">Photo coming soon</p>
          {process.env.NODE_ENV !== "production" && <p className="mt-3 text-xs text-ivoria/60">Add public/images/owner-portrait.jpg</p>}
        </div>
      )}
    </figure>
  );
}
