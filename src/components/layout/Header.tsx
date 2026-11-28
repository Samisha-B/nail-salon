"use client";

import Link from "next/link";
import { useState } from "react";
import { navLinks, salon } from "@/config/salon";
import BrandMark from "@/components/brand/BrandMark";

const primary = "whitespace-nowrap rounded-full bg-petal px-5 py-2 text-xs uppercase tracking-[0.2em] text-night transition hover:bg-ivoria focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ivoria active:scale-95";
const secondary = "whitespace-nowrap rounded-full border border-ivoria/50 px-5 py-2 text-xs uppercase tracking-[0.2em] text-ivoria transition hover:bg-ivoria hover:text-night focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ivoria active:scale-95";
const navLink = "whitespace-nowrap text-[0.68rem] uppercase tracking-[0.2em] text-ivoria/80 transition hover:text-ivoria xl:text-[0.72rem] xl:tracking-[0.28em]";

// Floating glass bar: a frosted plum pill that sits above the page, readable on both the dark hero and light pages.
const glass = "border border-white/20 bg-plum/55 backdrop-blur-xl backdrop-saturate-150 shadow-[0_8px_32px_rgba(20,8,30,0.35),inset_0_1px_0_rgba(255,255,255,0.22)]";

// The full menu needs about 1280px; below that the menu button is shown so nothing ever wraps onto two lines.
export default function Header({ whatsappHref }: { whatsappHref: string }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-[200] px-3 sm:top-4 sm:px-5">
      <div className={`pointer-events-auto relative mx-auto max-w-7xl ${open ? "rounded-3xl" : "rounded-full"} ${glass} transition-[border-radius]`}>
        <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" aria-label={`${salon.name}, home`} className="flex shrink-0 items-center gap-2.5 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ivoria">
            <BrandMark tone="dark" className="h-9 w-9 shrink-0" />
            <span className="whitespace-nowrap font-serif text-xl leading-none tracking-wide text-ivoria sm:text-2xl">{salon.name}</span>
          </Link>

          <nav className="hidden items-center gap-5 xl:flex xl:gap-6" aria-label="Main">
            {navLinks.map((l) => (
              <Link key={l.href} href={l.href} className={navLink}>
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

          <div className="flex items-center gap-2 xl:hidden">
            <Link href="/book" onClick={() => setOpen(false)} className="whitespace-nowrap rounded-full bg-petal px-4 py-2 text-[0.65rem] uppercase tracking-[0.18em] text-night active:scale-95">
              Book
            </Link>
            <button type="button" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex h-10 w-10 flex-col items-center justify-center gap-1.5">
              <span className={`h-px w-6 bg-ivoria transition ${open ? "translate-y-[7px] rotate-45" : ""}`} />
              <span className={`h-px w-6 bg-ivoria transition ${open ? "opacity-0" : ""}`} />
              <span className={`h-px w-6 bg-ivoria transition ${open ? "-translate-y-[7px] -rotate-45" : ""}`} />
            </button>
          </div>
        </div>

        {open && (
          <nav className="border-t border-white/15 px-6 py-6 xl:hidden" aria-label="Mobile">
            <ul className="flex flex-col gap-5">
              {navLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} onClick={() => setOpen(false)} className="font-serif text-2xl text-ivoria">
                    {l.label}
                  </Link>
                </li>
              ))}
              <li className="flex flex-wrap gap-3">
                <Link href="/book" onClick={() => setOpen(false)} className="inline-block rounded-full bg-petal px-6 py-3 text-xs uppercase tracking-[0.2em] text-night">
                  Book an Appointment
                </Link>
                <a href={whatsappHref} target="_blank" rel="noreferrer" className="inline-block rounded-full border border-ivoria/50 px-6 py-3 text-xs uppercase tracking-[0.2em] text-ivoria">
                  WhatsApp
                </a>
              </li>
            </ul>
          </nav>
        )}
      </div>
    </header>
  );
}
