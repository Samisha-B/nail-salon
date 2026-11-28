import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { logout } from "../actions";
import AdminNav from "./AdminNav";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const signOut = (
    <form action={logout}>
      <button className="text-sm underline underline-offset-4">Log out</button>
    </form>
  );
  return (
    <div className="min-h-screen bg-[#FFFCF4] text-[#4A355B] md:pl-60">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col justify-between bg-[#4A355B] p-6 text-[#FFFCF4] md:flex">
        <div>
          <p className="font-serif text-2xl">Jia&apos;s Nailroom</p>
          <p className="mb-8 mt-1 text-xs uppercase tracking-[0.2em] opacity-60">Studio admin</p>
          <AdminNav variant="side" />
        </div>
        <div className="space-y-3">
          <Link href="/" target="_blank" className="block text-sm underline underline-offset-4 opacity-80 hover:opacity-100">View site</Link>
          <p className="truncate text-xs opacity-70">{admin.email}</p>
          {signOut}
        </div>
      </aside>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#C9A8B8]/50 bg-[#FFFCF4]/95 px-5 py-4 backdrop-blur md:hidden">
        <p className="font-serif text-xl">Jia&apos;s Nailroom</p>
        <div className="flex items-center gap-4">
          <Link href="/" target="_blank" className="text-sm underline underline-offset-4">Site</Link>
          {signOut}
        </div>
      </header>
      <main className="p-5 pb-28 md:p-10">{children}</main>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#C9A8B8]/50 bg-[#FFFCF4] pb-[env(safe-area-inset-bottom)] md:hidden">
        <AdminNav variant="bottom" />
      </div>
    </div>
  );
}
