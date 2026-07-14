import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/require-role";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const auth = await requireRole(["super_admin", "admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.message }, { status: auth.status });

  const body = await request.json();
  const {
    full_name,
    email,
    phone,
    date_of_birth,
    id_doc_type,
    id_doc_number,
    previous_experience,
  } = body as {
    full_name: string;
    email: string;
    phone?: string;
    date_of_birth?: string;
    id_doc_type?: string;
    id_doc_number?: string;
    previous_experience?: unknown[];
  };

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

  const userId = data.user.id;

  // handle_new_user trigger created the profile with role='admin' by default — fix it up.
  await admin
    .from("profiles")
    .update({ full_name, phone: phone || null, role: "caretaker", status: "invitation_sent" } as never)
    .eq("id", userId);

  await admin.from("caretaker_details").upsert({
    profile_id: userId,
    date_of_birth: date_of_birth || null,
    id_doc_type: id_doc_type || null,
    id_doc_number: id_doc_number || null,
    previous_experience: previous_experience ?? [],
  } as never);

  return NextResponse.json({ id: userId });
}
