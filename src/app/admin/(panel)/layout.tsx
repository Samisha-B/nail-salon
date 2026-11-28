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
          <p className="mb-8 font-serif text-2xl">Jia&apos;s Nailroom</p>
          <AdminNav variant="side" />
        </div>
        <div className="space-y-2">
          <p className="truncate text-xs opacity-70">{admin.email}</p>
          {signOut}
        </div>
      </aside>
      <header className="flex items-center justify-between border-b border-[#C9A8B8]/50 px-5 py-4 md:hidden">
        <p className="font-serif text-xl">Jia&apos;s Nailroom</p>
        {signOut}
      </header>
      <main className="p-5 pb-24 md:p-10">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 border-t border-[#C9A8B8]/50 bg-[#FFFCF4] md:hidden">
        <AdminNav variant="bottom" />
      </nav>
    </div>
  );
}
