import Link from "next/link";
import { salon } from "@/config/salon";

// First thing on the homepage: brand statement and the booking buttons. The immersive Selected Work scene comes after it.
export default function HomeIntro({ whatsappHref }: { whatsappHref: string }) {
  return (
    <section className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-night px-6 pb-20 pt-28 text-center text-ivoria">
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(ellipse at 50% 40%, rgba(74,53,91,0.7), transparent 70%)" }}
      />
      <p className="eyebrow relative mb-6 text-mauve">
        {salon.name} &middot; {salon.address.city}
      </p>
      <h1 className="relative font-serif text-[clamp(3rem,9vw,8rem)] font-light leading-[0.95]">
        {salon.tagline}
        <br />
        <em className="font-normal text-petal">in {salon.address.city}</em>
      </h1>
      <p className="relative mt-8 max-w-md text-ivoria/75">
        Nail art and nail care. Choose your services, pick a time and reserve your slot online with a small deposit.
      </p>
      <div className="relative mt-10 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/book"
          className="rounded-full bg-petal px-9 py-4 text-xs uppercase tracking-[0.25em] text-night transition hover:bg-ivoria focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ivoria active:scale-95"
        >
          Book an Appointment
        </Link>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          className="rounded-full border border-ivoria/60 px-7 py-4 text-xs uppercase tracking-[0.25em] text-ivoria transition hover:bg-ivoria hover:text-night focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ivoria active:scale-95"
        >
          Book on WhatsApp
        </a>
      </div>
      <p className="eyebrow absolute bottom-8 left-1/2 -translate-x-1/2 text-mauve/80">Scroll for selected work</p>
    </section>
  );
}
