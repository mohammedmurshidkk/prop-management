import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/require-role";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const auth = await requireRole(["super_admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.message }, { status: auth.status });

  const body = await request.json();
  const { full_name, email, phone } = body as { full_name: string; email: string; phone?: string };

  if (!full_name || !email) {
    return NextResponse.json({ error: "Name and email are required" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { full_name },
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin}/reset-password`,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  // handle_new_user trigger already created the profile row with role='admin'; fill in the rest.
  await admin
    .from("profiles")
    .update({ full_name, phone: phone || null, status: "invitation_sent" } as never)
    .eq("id", data.user.id);

  return NextResponse.json({ id: data.user.id });
}
