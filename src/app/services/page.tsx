import type { Metadata } from "next";

export const metadata: Metadata = { title: "Services | Jia's Nailroom" };

// Shell only. In Phase 2 these come from the database and the admin panel.
const categories = [
  "Nail Extensions", "Gel Polish", "BIAB", "Russian Manicure", "Acrylic Nails", "Soft Gel Extensions",
  "Nail Art", "Refills", "Removal", "Manicure", "Pedicure", "Nail Repair",
];

export default function ServicesPage() {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-24 pt-32">
      <p className="eyebrow mb-4 text-mauve">The menu</p>
      <h1 className="font-serif text-[clamp(2.5rem,7vw,5rem)] font-light text-plum">
        Our <em className="text-petal">services</em>
      </h1>
      <div className="gold-line mt-6 w-48" />
      <p className="mt-4 max-w-xl text-plum/70">Full descriptions, photos and prices will appear here soon.</p>
      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <li key={c} className="rounded-2xl border border-gold/40 bg-white/40 p-6 transition hover:-translate-y-1 hover:shadow-lg">
            <p className="font-serif text-2xl text-plum">{c}</p>
            <p className="eyebrow mt-3 text-[0.62rem] text-mauve">Details coming soon</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
