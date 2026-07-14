import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/require-role";
import { createAdminClient } from "@/lib/supabase/admin";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(["super_admin", "admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.message }, { status: auth.status });

  const { id } = await params;
  const body = await request.json();
  const {
    full_name,
    phone,
    status,
    date_of_birth,
    id_doc_type,
    id_doc_number,
    previous_experience,
  } = body as {
    full_name?: string;
    phone?: string;
    status?: string;
    date_of_birth?: string;
    id_doc_type?: string;
    id_doc_number?: string;
    previous_experience?: unknown[];
  };

  const admin = createAdminClient();

  const { error: profileError } = await admin
    .from("profiles")
    .update({
      ...(full_name !== undefined ? { full_name } : {}),
      ...(phone !== undefined ? { phone: phone || null } : {}),
      ...(status !== undefined ? { status } : {}),
    } as never)
    .eq("id", id);

  if (profileError) return NextResponse.json({ error: profileError.message }, { status: 400 });

  if (date_of_birth !== undefined || id_doc_type !== undefined || id_doc_number !== undefined || previous_experience !== undefined) {
    const { error: detailsError } = await admin.from("caretaker_details").upsert({
      profile_id: id,
      date_of_birth: date_of_birth || null,
      id_doc_type: id_doc_type || null,
      id_doc_number: id_doc_number || null,
      previous_experience: previous_experience ?? [],
    } as never);
    if (detailsError) return NextResponse.json({ error: detailsError.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(["super_admin", "admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.message }, { status: auth.status });

  const { id } = await params;
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(id);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
