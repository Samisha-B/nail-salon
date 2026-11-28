import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import BrandMark from "@/components/brand/BrandMark";
import { logout } from "../actions";
import AdminNav from "./AdminNav";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const signOut = (variant: "light" | "dark") => (
    <form action={logout}>
      <button className={variant === "dark" ? "btn btn-light btn-sm w-full" : "btn btn-secondary btn-sm"}>Log out</button>
    </form>
  );
  return (
    <div className="min-h-screen bg-ivoria text-plum md:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col justify-between bg-plum p-5 text-ivoria md:flex">
        <div>
          <Link href="/admin" className="flex items-center gap-3 rounded-lg p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ivoria">
            <BrandMark tone="dark" className="h-11 w-11 shrink-0" />
            <span>
              <span className="block font-serif text-xl leading-none">Jia&apos;s Nailroom</span>
              <span className="eyebrow mt-1.5 block text-[0.6rem] text-mauve">Studio admin</span>
            </span>
          </Link>
          <div className="my-6 h-px bg-gradient-to-r from-gold/70 to-transparent" />
          <AdminNav variant="side" />
        </div>
        <div className="space-y-3 border-t border-white/10 pt-4">
          <Link href="/" target="_blank" className="block text-sm text-ivoria/80 underline underline-offset-4 hover:text-ivoria">View site</Link>
          <p className="truncate text-xs text-ivoria/60">{admin.email}</p>
          {signOut("dark")}
        </div>
      </aside>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-mauve/40 bg-ivoria/95 px-5 py-3 backdrop-blur md:hidden">
        <Link href="/admin" className="flex items-center gap-2">
          <BrandMark tone="light" className="h-8 w-8" />
          <span className="font-serif text-xl">Jia&apos;s Nailroom</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/" target="_blank" className="text-sm underline underline-offset-4">Site</Link>
          {signOut("light")}
        </div>
      </header>
      <main className="px-5 pb-28 pt-6 md:px-10 md:py-10">{children}</main>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-mauve/40 bg-ivoria pb-[env(safe-area-inset-bottom)] md:hidden">
        <AdminNav variant="bottom" />
      </div>
    </div>
  );
}
