import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { createClient } from "@/lib/supabase/server";
import { adminUsers } from "@/db/schema";

export async function getAdminUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { db, close } = getDb();
  try {
    const rows = await db.select().from(adminUsers).where(eq(adminUsers.id, user.id)).limit(1);
    return rows[0] ?? null;
  } finally {
    await close();
  }
}

// For admin pages: redirects non-admins to login.
export async function requireAdmin() {
  const admin = await getAdminUser();
  if (!admin) redirect("/admin/login?error=denied");
  return admin;
}

// For /api/admin routes: returns null when not an admin, so the route can answer 401/403.
export async function requireAdminApi() {
  return getAdminUser();
}
