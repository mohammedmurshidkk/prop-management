import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/types/database";

export async function requireRole(roles: UserRole[]) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false as const, status: 401, message: "Not authenticated" };

  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  const profile = data as { role: UserRole } | null;

  if (!profile || !roles.includes(profile.role)) {
    return { ok: false as const, status: 403, message: "Not authorized" };
  }

  return { ok: true as const, userId: user.id, role: profile.role };
}
