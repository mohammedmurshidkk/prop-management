import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/require-role";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(["super_admin", "admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.message }, { status: auth.status });

  const { id } = await params;
  const admin = createAdminClient();

  const { data: userRes, error: userError } = await admin.auth.admin.getUserById(id);
  if (userError || !userRes.user?.email) {
    return NextResponse.json({ error: "Could not find this user's email" }, { status: 400 });
  }

  const { error } = await admin.auth.admin.inviteUserByEmail(userRes.user.email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin}/reset-password`,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await admin.from("profiles").update({ status: "invitation_sent" } as never).eq("id", id);
  return NextResponse.json({ ok: true });
}
