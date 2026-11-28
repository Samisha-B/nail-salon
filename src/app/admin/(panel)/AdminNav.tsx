"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const adminLinks = [
  { href: "/admin", label: "Today" },
  { href: "/admin/bookings", label: "Bookings" },
  { href: "/admin/services", label: "Services" },
  { href: "/admin/gallery", label: "Gallery" },
  { href: "/admin/reels", label: "Reels" },
  { href: "/admin/settings", label: "Settings" },
];

export default function AdminNav({ variant }: { variant: "side" | "bottom" }) {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === href : path.startsWith(href));
  if (variant === "side") {
    return (
      <nav className="flex flex-col gap-1">
        {adminLinks.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-lg px-4 py-2 text-sm ${active(l.href) ? "bg-[#FFFCF4] text-[#4A355B]" : "text-[#FFFCF4]/80 hover:bg-white/10"}`}
          >
            {l.label}
          </Link>
        ))}
      </nav>
    );
  }
  return (
    <div className="flex justify-around">
      {adminLinks.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={`px-1 py-3 text-[11px] ${active(l.href) ? "font-semibold text-[#4A355B]" : "text-[#4A355B]/60"}`}
        >
          {l.label}
        </Link>
      ))}
    </div>
  );
}
