import type { Metadata } from "next";
import Link from "next/link";
import { salon } from "@/config/salon";
import { getServicesData } from "@/lib/content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About | Jia's Nailroom",
  description: `About ${salon.name}, a nail salon in ${salon.address.city}, ${salon.address.region}, established ${salon.established}.`,
};

export default async function AboutPage() {
  const { menu, info } = await getServicesData();
  const names = menu.groups.map((g) => g.cat.name);

  return (
    <section className="mx-auto max-w-3xl px-5 pb-24 pt-32">
      <p className="eyebrow mb-4 text-mauve">Our story</p>
      <h1 className="font-serif text-[clamp(2.5rem,7vw,5rem)] font-light text-plum">
        About <em className="text-petal">{info.name}</em>
      </h1>
      <div className="gold-line mt-6 w-48" />

      <p className="mt-8 text-lg text-plum/80">
        {info.name} is a nail salon at {info.addressLine}, {info.city}, {info.region}, established in {salon.established}.
        {names.length > 0 && ` We offer ${names.join(", ")}.`}
        {info.bulkOrders && " Bulk orders are welcome."}
      </p>

      <dl className="mt-12 grid gap-8 sm:grid-cols-2">
        <div>
          <dt className="eyebrow text-mauve">Established</dt>
          <dd className="mt-2 font-serif text-2xl text-plum">{salon.established}</dd>
        </div>
        <div>
          <dt className="eyebrow text-mauve">Location</dt>
          <dd className="mt-2 text-plum/80">
            {info.addressLine}, {info.city}, {info.region}
            <br />
            <a href={info.mapsUrl} target="_blank" rel="noreferrer" className="text-sm underline decoration-gold underline-offset-4">Open in Google Maps</a>
          </dd>
        </div>
        <div>
          <dt className="eyebrow text-mauve">Opening hours</dt>
          <dd className="mt-2 space-y-1 text-plum/80">
            {info.hours.length === 0 ? (
              <span>Message us for opening hours.</span>
            ) : (
              info.hours.map((h) => (
                <span key={h.day} className="flex justify-between gap-6">
                  <span>{h.day}</span>
                  <span>{h.text}</span>
                </span>
              ))
            )}
          </dd>
        </div>
        <div>
          <dt className="eyebrow text-mauve">Contact</dt>
          <dd className="mt-2 space-y-1 text-plum/80">
            <span className="block">{info.phoneDisplay}</span>
            <a href={info.instagramUrl} target="_blank" rel="noreferrer" className="block underline decoration-gold underline-offset-4">Instagram @{info.instagramHandle}</a>
          </dd>
        </div>
      </dl>

      <div className="mt-14 flex flex-wrap gap-4">
        <Link href="/services" className="rounded-full bg-plum px-8 py-3 text-xs uppercase tracking-[0.25em] text-ivoria transition hover:bg-petal hover:text-plum">See services</Link>
        <Link href="/policies" className="rounded-full border border-gold/60 px-8 py-3 text-xs uppercase tracking-[0.25em] text-plum transition hover:bg-plum hover:text-ivoria">Policies</Link>
      </div>
    </section>
  );
}
