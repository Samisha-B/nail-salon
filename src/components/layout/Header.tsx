"use client";

import Link from "next/link";
import { useState } from "react";
import { navLinks, salon } from "@/config/salon";

const primary = "rounded-full bg-plum px-5 py-2 text-xs uppercase tracking-[0.2em] text-ivoria transition hover:bg-petal hover:text-plum focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum active:scale-95";
const secondary = "rounded-full border border-plum/40 px-5 py-2 text-xs uppercase tracking-[0.2em] text-plum transition hover:bg-plum hover:text-ivoria focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum active:scale-95";

export default function Header({ whatsappHref }: { whatsappHref: string }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-0 z-[200] border-b border-gold/30 bg-ivoria/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5">
        <Link href="/" className="font-serif text-2xl tracking-wide text-plum">
          {salon.name}
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
          {navLinks.map((l) => (
            <Link key={l.href} href={l.href} className="eyebrow text-plum/80 transition hover:text-plum">
              {l.label}
            </Link>
          ))}
          <Link href="/book" className={primary}>
            Book an Appointment
          </Link>
          <a href={whatsappHref} target="_blank" rel="noreferrer" className={secondary}>
            WhatsApp
          </a>
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <Link href="/book" onClick={() => setOpen(false)} className="rounded-full bg-plum px-4 py-2 text-[0.65rem] uppercase tracking-[0.18em] text-ivoria active:scale-95">
            Book
          </Link>
          <button type="button" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex h-10 w-10 flex-col items-center justify-center gap-1.5">
            <span className={`h-px w-6 bg-plum transition ${open ? "translate-y-[7px] rotate-45" : ""}`} />
            <span className={`h-px w-6 bg-plum transition ${open ? "opacity-0" : ""}`} />
            <span className={`h-px w-6 bg-plum transition ${open ? "-translate-y-[7px] -rotate-45" : ""}`} />
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-gold/30 bg-ivoria px-5 py-6 md:hidden" aria-label="Mobile">
          <ul className="flex flex-col gap-5">
            {navLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={() => setOpen(false)} className="font-serif text-2xl text-plum">
                  {l.label}
                </Link>
              </li>
            ))}
            <li className="flex flex-wrap gap-3">
              <Link href="/book" onClick={() => setOpen(false)} className="inline-block rounded-full bg-plum px-6 py-3 text-xs uppercase tracking-[0.2em] text-ivoria">
                Book an Appointment
              </Link>
              <a href={whatsappHref} target="_blank" rel="noreferrer" className="inline-block rounded-full border border-plum/40 px-6 py-3 text-xs uppercase tracking-[0.2em] text-plum">
                WhatsApp
              </a>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
