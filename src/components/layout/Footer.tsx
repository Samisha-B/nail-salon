import Link from "next/link";
import { navLinks, salon } from "@/config/salon";
import type { SiteInfo } from "@/lib/content";

export default function Footer({ info, whatsappHref }: { info: SiteInfo | null; whatsappHref: string }) {
  const addressLine = info?.addressLine ?? salon.address.line;
  const city = info?.city ?? salon.address.city;
  const phoneTel = info?.phoneTel ?? salon.phoneTel;
  const phoneDisplay = info?.phoneDisplay ?? salon.phoneDisplay;
  const igUrl = info?.instagramUrl ?? salon.instagram.url;
  const igHandle = info?.instagramHandle ?? salon.instagram.handle;

  return (
    <footer className="bg-night text-ivoria">
      <div className="gold-line" />
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-3">
        <div>
          <p className="font-serif text-3xl">{salon.name}</p>
          <p className="eyebrow mt-3 text-mauve">Est. {salon.established} &bull; {salon.tagline}</p>
        </div>
        <div>
          <p className="eyebrow mb-4 text-mauve">Explore</p>
          <ul className="space-y-2">
            {navLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-ivoria/80 transition hover:text-petal">{l.label}</Link>
              </li>
            ))}
            <li>
              <Link href="/policies" className="text-ivoria/80 transition hover:text-petal">Policies</Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-4 text-mauve">Visit &amp; connect</p>
          <ul className="space-y-2 text-ivoria/80">
            <li>{addressLine}, {city}</li>
            <li><a href={`tel:${phoneTel}`} className="hover:text-petal">{phoneDisplay}</a></li>
            <li><a href={whatsappHref} target="_blank" rel="noreferrer" className="hover:text-petal">WhatsApp</a></li>
            <li><a href={igUrl} target="_blank" rel="noreferrer" className="hover:text-petal">Instagram @{igHandle}</a></li>
            {info?.email && <li><a href={`mailto:${info.email}`} className="hover:text-petal">{info.email}</a></li>}
          </ul>
        </div>
      </div>
      <p className="pb-8 text-center text-xs text-ivoria/50">&copy; {new Date().getFullYear()} {salon.name}. All rights reserved.</p>
    </footer>
  );
}
