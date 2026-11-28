"use client";

import Link from "next/link";
import { useState } from "react";
import { navLinks, salon } from "@/config/salon";

export default function Header({ whatsappHref }: { whatsappHref: string }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-0 z-[200] border-b border-gold/30 bg-ivoria/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="font-serif text-2xl tracking-wide text-plum">
          {salon.name}
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
          {navLinks.map((l) => (
            <Link key={l.href} href={l.href} className="eyebrow text-plum/80 transition hover:text-plum">
              {l.label}
            </Link>
          ))}
          <a href={whatsappHref} target="_blank" rel="noreferrer" className="rounded-full bg-plum px-5 py-2 text-xs uppercase tracking-[0.2em] text-ivoria transition hover:bg-petal hover:text-plum">
            Book on WhatsApp
          </a>
        </nav>

        <button type="button" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex h-10 w-10 flex-col items-center justify-center gap-1.5 md:hidden">
          <span className={`h-px w-6 bg-plum transition ${open ? "translate-y-[7px] rotate-45" : ""}`} />
          <span className={`h-px w-6 bg-plum transition ${open ? "opacity-0" : ""}`} />
          <span className={`h-px w-6 bg-plum transition ${open ? "-translate-y-[7px] -rotate-45" : ""}`} />
        </button>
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
            <li>
              <a href={whatsappHref} target="_blank" rel="noreferrer" className="inline-block rounded-full bg-plum px-6 py-3 text-xs uppercase tracking-[0.2em] text-ivoria">
                Book on WhatsApp
              </a>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
