import type { Metadata } from "next";
import Link from "next/link";
import { getSeo, getServicesData } from "@/lib/content";
import { inr, waLink } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeo("/services");
  return {
    title: seo?.title || "Services | Jia's Nailroom",
    description: seo?.description || undefined,
  };
}

// Services have no photo in the database yet, so every card gets the same plum placeholder.
function ServiceVisual({ name }: { name: string }) {
  return (
    <div aria-hidden="true" className="flex aspect-[16/9] items-center justify-center bg-gradient-to-br from-plum to-night">
      <span className="font-serif text-5xl text-petal/80">{name.trim().charAt(0).toUpperCase()}</span>
    </div>
  );
}

const primary = "rounded-full bg-plum px-8 py-3 text-xs uppercase tracking-[0.25em] text-ivoria transition hover:bg-petal hover:text-plum focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plum active:scale-95";
const secondary = "rounded-full border border-plum/40 px-8 py-3 text-xs uppercase tracking-[0.25em] text-plum transition hover:bg-plum hover:text-ivoria focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plum active:scale-95";

export default async function ServicesPage() {
  const { menu, info } = await getServicesData();
  const wa = waLink(info.whatsapp, `Hi ${info.name}! I'd like to book an appointment.`);

  return (
    <section className="mx-auto max-w-6xl px-5 pb-24 pt-32">
      <p className="eyebrow mb-4 text-mauve">The menu</p>
      <h1 className="font-serif text-[clamp(2.5rem,7vw,5rem)] font-light text-plum">
        Our <em className="text-petal">services</em>
      </h1>
      <div className="gold-line mt-6 w-48" />

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Link href="/book" className={primary}>Book an Appointment</Link>
        <a href={wa} target="_blank" rel="noreferrer" className={secondary}>Book on WhatsApp</a>
      </div>

      {menu.groups.length > 1 && (
        <nav aria-label="Jump to a category" className="mt-8 flex flex-wrap gap-3">
          {menu.groups.map(({ cat }) => (
            <a key={cat.id} href={`#${cat.slug}`} className="rounded-full border border-gold/60 px-4 py-2 text-xs uppercase tracking-[0.18em] text-plum transition hover:bg-plum hover:text-ivoria focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum">
              {cat.name}
            </a>
          ))}
        </nav>
      )}

      {menu.groups.length === 0 ? (
        <p className="mt-12 max-w-xl text-plum/70">Our menu is being updated. Message us on WhatsApp for services and prices.</p>
      ) : (
        menu.groups.map(({ cat, items }) => (
          <div key={cat.id} id={cat.slug} className="mt-14 scroll-mt-24">
            <h2 className="font-serif text-3xl text-plum">{cat.name}</h2>
            {cat.description && <p className="mt-2 max-w-xl text-sm text-plum/70">{cat.description}</p>}
            <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((s) => (
                <li key={s.id} className="flex flex-col overflow-hidden rounded-2xl border border-gold/40 bg-white/50">
                  <ServiceVisual name={s.name} />
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="font-serif text-2xl text-plum">{s.name}</h3>
                      <p className="shrink-0 font-serif text-2xl text-plum">{inr(s.pricePaise)}</p>
                    </div>
                    {s.durationMin > 0 && <p className="eyebrow mt-2 text-[0.62rem] text-mauve">{s.durationMin} min</p>}
                    {s.description && <p className="mt-3 text-sm text-plum/70">{s.description}</p>}
                    <div className="mt-auto pt-6">
                      <Link
                        href={`/book?service=${s.id}`}
                        className="inline-block rounded-full border border-plum/40 px-6 py-2.5 text-xs uppercase tracking-[0.2em] text-plum transition hover:bg-plum hover:text-ivoria focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum active:scale-95"
                      >
                        Book this service
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}

      {menu.addOns.length > 0 && (
        <div className="mt-14">
          <h2 className="font-serif text-3xl text-plum">Add-ons</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {menu.addOns.map((a) => (
              <li key={a.id} className="flex items-baseline justify-between rounded-2xl border border-gold/40 bg-white/40 px-6 py-4">
                <span className="text-plum">{a.name}</span>
                <span className="font-serif text-lg text-plum">+{inr(a.pricePaise)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-plum/60">Add-ons can be chosen while booking.</p>
        </div>
      )}
    </section>
  );
}
