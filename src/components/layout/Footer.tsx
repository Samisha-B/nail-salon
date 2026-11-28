import Link from "next/link";
import { navLinks, salon, whatsappLink } from "@/config/salon";

export default function Footer() {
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
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-4 text-mauve">Visit &amp; connect</p>
          <ul className="space-y-2 text-ivoria/80">
            <li>{salon.address.line}, {salon.address.city}</li>
            <li><a href={`tel:${salon.phoneTel}`} className="hover:text-petal">{salon.phoneDisplay}</a></li>
            <li><a href={whatsappLink()} target="_blank" rel="noreferrer" className="hover:text-petal">WhatsApp</a></li>
            <li><a href={salon.instagram.url} target="_blank" rel="noreferrer" className="hover:text-petal">Instagram @{salon.instagram.handle}</a></li>
          </ul>
        </div>
      </div>
      <p className="pb-8 text-center text-xs text-ivoria/50">&copy; {new Date().getFullYear()} {salon.name}. All rights reserved.</p>
    </footer>
  );
}
