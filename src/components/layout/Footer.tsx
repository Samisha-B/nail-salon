import Link from "next/link";
import { navLinks, salon } from "@/config/salon";
import type { SiteInfo } from "@/lib/content";
import { ArrowIcon, ClockIcon, InstagramIcon, MailIcon, PhoneIcon, PinIcon, WhatsAppIcon } from "@/components/ui/Icons";

const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petal";
const hover = `transition hover:text-petal ${focus}`;
const social = `flex h-11 w-11 items-center justify-center rounded-full border border-ivoria/30 text-ivoria transition hover:border-petal hover:bg-petal hover:text-plum ${focus}`;

function Row({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 shrink-0 text-petal">{icon}</span>
      <span className="min-w-0">{children}</span>
    </li>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="eyebrow mb-5 text-mauve">{children}</h2>;
}

export default function Footer({ info, whatsappHref }: { info: SiteInfo | null; whatsappHref: string }) {
  const addressLine = info?.addressLine ?? salon.address.line;
  const city = info?.city ?? salon.address.city;
  const region = info?.region ?? salon.address.region;
  const phoneTel = info?.phoneTel ?? salon.phoneTel;
  const phoneDisplay = info?.phoneDisplay ?? salon.phoneDisplay;
  const igUrl = info?.instagramUrl ?? salon.instagram.url;
  const igHandle = info?.instagramHandle ?? salon.instagram.handle;
  const email = info?.email;
  const hours = info?.hours ?? [];
  const address = [addressLine, city, region].filter(Boolean).join(", ");
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;

  return (
    <footer className="bg-plum text-ivoria">
      <div className="gold-line" />
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-1">
          <p className="font-serif text-3xl">{salon.name}</p>
          <p className="eyebrow mt-3 text-mauve">Est. {salon.established} &bull; {salon.tagline}</p>
          <p className="mt-5 max-w-xs text-sm text-ivoria/85">Nail art and nail care in {city}. Book your set online with a small deposit.</p>
          <Link
            href="/book"
            className={`mt-6 inline-flex items-center gap-2 rounded-full bg-petal px-6 py-3 text-xs uppercase tracking-[0.2em] text-plum transition hover:bg-ivoria active:scale-95 ${focus}`}
          >
            Book an Appointment <ArrowIcon className="h-4 w-4" />
          </Link>
          <ul className="mt-6 flex gap-3" aria-label="Social and contact">
            <li><a href={igUrl} target="_blank" rel="noreferrer" aria-label={`Instagram @${igHandle}`} className={social}><InstagramIcon /></a></li>
            <li><a href={whatsappHref} target="_blank" rel="noreferrer" aria-label="WhatsApp" className={social}><WhatsAppIcon /></a></li>
            <li><a href={`tel:${phoneTel}`} aria-label={`Call ${phoneDisplay}`} className={social}><PhoneIcon /></a></li>
            {email && <li><a href={`mailto:${email}`} aria-label="Email" className={social}><MailIcon /></a></li>}
          </ul>
        </div>

        <nav aria-label="Footer">
          <Heading>Explore</Heading>
          <ul className="space-y-3 text-ivoria/90">
            {navLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={hover}>{l.label}</Link>
              </li>
            ))}
            <li><Link href="/book" className={hover}>Book online</Link></li>
            <li><Link href="/policies" className={hover}>Policies</Link></li>
          </ul>
        </nav>

        <div>
          <Heading>Visit &amp; connect</Heading>
          <ul className="space-y-4 text-ivoria/90">
            <Row icon={<PinIcon />}>
              {address}
              <br />
              <a href={directions} target="_blank" rel="noreferrer" className={`text-sm underline decoration-gold underline-offset-4 ${hover}`}>Get directions</a>
            </Row>
            <Row icon={<PhoneIcon />}><a href={`tel:${phoneTel}`} className={hover}>{phoneDisplay}</a></Row>
            <Row icon={<WhatsAppIcon />}><a href={whatsappHref} target="_blank" rel="noreferrer" className={hover}>Chat on WhatsApp</a></Row>
            <Row icon={<InstagramIcon />}><a href={igUrl} target="_blank" rel="noreferrer" className={hover}>@{igHandle}</a></Row>
            {email && <Row icon={<MailIcon />}><a href={`mailto:${email}`} className={`break-all ${hover}`}>{email}</a></Row>}
          </ul>
        </div>

        <div>
          <Heading>Opening hours</Heading>
          {hours.length === 0 ? (
            <p className="flex items-start gap-3 text-ivoria/90">
              <span className="mt-0.5 shrink-0 text-petal"><ClockIcon /></span>
              Message us for opening hours.
            </p>
          ) : (
            <ul className="space-y-2 text-sm text-ivoria/90">
              {hours.map((h) => (
                <li key={h.day} className="flex items-center gap-3">
                  <span className="shrink-0 text-petal"><ClockIcon className="h-4 w-4" /></span>
                  <span className="flex flex-1 justify-between gap-4">
                    <span>{h.day}</span>
                    <span>{h.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="border-t border-ivoria/15">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-ivoria/75 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} {salon.name}. All rights reserved.</p>
          <p className="flex gap-5">
            <Link href="/policies" className={hover}>Policies</Link>
            <Link href="/faq" className={hover}>FAQ</Link>
            <Link href="/contact" className={hover}>Contact</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
