import type { Metadata } from "next";
import Link from "next/link";
import { getGalleryData } from "@/lib/content-pages";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gallery | Jia's Nailroom",
  description: "Nail art, gel, extensions and manicures by Jia's Nailroom in Amritsar.",
};

const pill = "rounded-full border border-gold/60 px-4 py-2 text-xs uppercase tracking-[0.18em] transition";

export default async function GalleryPage({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const { cat } = await searchParams;
  const { items, cats } = await getGalleryData();
  const shown = cat ? items.filter((i) => i.categorySlug === cat) : items;

  return (
    <section className="mx-auto max-w-6xl px-5 pb-24 pt-32">
      <p className="eyebrow mb-4 text-mauve">Selected work</p>
      <h1 className="font-serif text-[clamp(2.5rem,7vw,5rem)] font-light text-plum">
        The <em className="text-petal">gallery</em>
      </h1>
      <div className="gold-line mt-6 w-48" />

      {cats.length > 0 && (
        <nav aria-label="Filter by category" className="mt-8 flex flex-wrap gap-3">
          <Link href="/gallery" className={`${pill} ${!cat ? "bg-plum text-ivoria" : "text-plum hover:bg-plum hover:text-ivoria"}`}>All</Link>
          {cats.map((c) => (
            <Link key={c.slug} href={`/gallery?cat=${c.slug}`} className={`${pill} ${cat === c.slug ? "bg-plum text-ivoria" : "text-plum hover:bg-plum hover:text-ivoria"}`}>
              {c.name}
            </Link>
          ))}
        </nav>
      )}

      {shown.length === 0 ? (
        <p className="mt-12 text-plum/70">New work is on its way. Follow us on Instagram to see the latest sets.</p>
      ) : (
        <ul className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3">
          {shown.map((g) => (
            <li key={g.id} className="relative aspect-[4/5] overflow-hidden rounded-2xl ring-1 ring-gold/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.url} alt={g.alt} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
