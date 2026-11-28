"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS: Record<string, string> = {
  today: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6l1.4 1.4m10 10l1.4 1.4m0-12.8l-1.4 1.4m-10 10l-1.4 1.4",
  bookings: "M8 3v3m8-3v3M4 9h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z",
  services: "M4 6h16M4 12h16M4 18h10",
  gallery: "M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M9 9h.01",
  reels: "M5 4h14v16H5zM10 9l5 3-5 3z",
  settings: "M4 7h10m4 0h2M4 17h2m4 0h10M14 4v6M8 14v6",
};

export const adminLinks = [
  { href: "/admin", label: "Today", icon: "today" },
  { href: "/admin/bookings", label: "Bookings", icon: "bookings" },
  { href: "/admin/services", label: "Services", icon: "services" },
  { href: "/admin/gallery", label: "Gallery", icon: "gallery" },
  { href: "/admin/reels", label: "Reels", icon: "reels" },
  { href: "/admin/settings", label: "Settings", icon: "settings" },
];

function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

export default function AdminNav({ variant }: { variant: "side" | "bottom" }) {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === href : path.startsWith(href));
  if (variant === "side") {
    return (
      <nav aria-label="Admin" className="flex flex-col gap-1">
        {adminLinks.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active(l.href) ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-ivoria ${
              active(l.href) ? "bg-petal font-medium text-plum shadow-sm" : "text-ivoria/80 hover:bg-white/10 hover:text-ivoria"
            }`}
          >
            <Icon name={l.icon} />
            {l.label}
          </Link>
        ))}
      </nav>
    );
  }
  return (
    <nav aria-label="Admin" className="grid grid-cols-6 gap-1 px-1">
      {adminLinks.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={active(l.href) ? "page" : undefined}
          className={`my-1 flex flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-orchid ${
            active(l.href) ? "bg-petal/40 font-semibold text-plum" : "text-plum/60 hover:bg-petal/20"
          }`}
        >
          <Icon name={l.icon} />
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
