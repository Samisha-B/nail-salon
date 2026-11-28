type Props = { embedSrc: string; mapsUrl: string; directionsUrl: string; address: string; approximate?: boolean };

// Shared interactive Google Map used by the About and Contact pages.
export default function MapEmbed({ embedSrc, mapsUrl, directionsUrl, address, approximate }: Props) {
  return (
    <div>
      <div className="overflow-hidden rounded-3xl border border-gold/40 bg-white/40">
        {embedSrc ? (
          <iframe
            title={`Map showing ${address}`}
            src={embedSrc}
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
            className="block aspect-[4/3] w-full md:aspect-[16/7]"
          />
        ) : (
          <div className="flex aspect-[4/3] w-full flex-col items-center justify-center bg-gradient-to-br from-plum to-night p-6 text-center text-ivoria/80 md:aspect-[16/7]">
            <p className="eyebrow text-mauve">Map</p>
            <p className="mt-3 font-serif text-2xl">Studio map coming soon</p>
            <p className="mt-2 text-sm text-ivoria/60">Set the studio address in admin Settings, or set MAP_EMBED_URL.</p>
          </div>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <a href={mapsUrl} target="_blank" rel="noreferrer" className="underline decoration-gold underline-offset-4">Open in Google Maps</a>
        {address && (
          <a href={directionsUrl} target="_blank" rel="noreferrer" className="underline decoration-gold underline-offset-4">Get directions</a>
        )}
        {embedSrc && approximate && <span className="text-plum/60">Pin placed from the address on file.</span>}
      </div>
    </div>
  );
}
