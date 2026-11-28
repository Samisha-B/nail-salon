import type { Metadata } from "next";
import Link from "next/link";
import { salon } from "@/config/salon";
import { getServicesData } from "@/lib/content";
import { resolveMap } from "@/lib/map";
import MapEmbed from "@/components/ui/MapEmbed";
import OwnerPortrait from "@/components/ui/OwnerPortrait";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About | Jia's Nailroom",
  description: `About ${salon.name}, a nail salon in ${salon.address.city}, ${salon.address.region}, established ${salon.established}.`,
};

export default async function AboutPage() {
  const { menu, info } = await getServicesData();
  const names = menu.groups.map((g) => g.cat.name);
  const map = resolveMap(info);

  return (
    <section className="mx-auto max-w-5xl px-5 pb-24 pt-32">
      <p className="eyebrow mb-4 text-mauve">Our story</p>
      <h1 className="font-serif text-[clamp(2.5rem,7vw,5rem)] font-light text-plum">
        About <em className="text-petal">{info.name}</em>
      </h1>
      <div className="gold-line mt-6 w-48" />

      <div className="mt-12 grid gap-12 md:grid-cols-[minmax(0,320px)_1fr] md:items-start">
        <OwnerPortrait name={info.name} />
        <div>
          <p className="text-lg text-plum/80">
            {info.name} is a nail salon at {info.addressLine}, {info.city}, {info.region}, established in {salon.established}.
            {names.length > 0 && ` We offer ${names.join(", ")}.`}
            {info.bulkOrders && " Bulk orders are welcome."}
          </p>

          <dl className="mt-10 grid gap-8 sm:grid-cols-2">
            <div>
              <dt className="eyebrow text-mauve">Established</dt>
              <dd className="mt-2 font-serif text-2xl text-plum">{salon.established}</dd>
            </div>
            <div>
              <dt className="eyebrow text-mauve">Contact</dt>
              <dd className="mt-2 space-y-1 text-plum/80">
                <span className="block">{info.phoneDisplay}</span>
                <a href={info.instagramUrl} target="_blank" rel="noreferrer" className="block underline decoration-gold underline-offset-4">Instagram @{info.instagramHandle}</a>
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="eyebrow text-mauve">Opening hours</dt>
              <dd className="mt-2 max-w-sm space-y-1 text-plum/80">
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
          </dl>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/book" className="rounded-full bg-plum px-8 py-3 text-xs uppercase tracking-[0.25em] text-ivoria transition hover:bg-petal hover:text-plum focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plum active:scale-95">Book an Appointment</Link>
            <Link href="/services" className="rounded-full border border-plum/40 px-8 py-3 text-xs uppercase tracking-[0.25em] text-plum transition hover:bg-plum hover:text-ivoria focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plum active:scale-95">See services</Link>
            <Link href="/policies" className="rounded-full border border-plum/40 px-8 py-3 text-xs uppercase tracking-[0.25em] text-plum transition hover:bg-plum hover:text-ivoria focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plum active:scale-95">Policies</Link>
          </div>
        </div>
      </div>

      <div className="mt-16">
        <p className="eyebrow mb-3 text-mauve">Find the studio</p>
        <p className="mb-5 font-serif text-2xl text-plum">{info.addressLine}, {info.city}, {info.region}</p>
        <MapEmbed {...map} />
      </div>
    </section>
  );
}
