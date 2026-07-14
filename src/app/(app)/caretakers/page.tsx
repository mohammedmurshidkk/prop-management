import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { CaretakersTable } from "@/components/caretakers/caretakers-table";
import { getAssignmentOptions, getCaretakerProfiles } from "@/lib/data/caretakers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { CaretakerRow } from "@/lib/data/caretakers";

export default async function CaretakersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ profiles, detailsById, assignmentCountById }, assignmentOptions] = await Promise.all([
    getCaretakerProfiles(supabase),
    getAssignmentOptions(supabase),
  ]);

  const admin = createAdminClient();
  const { data: authUsers } = await admin.auth.admin.listUsers({ perPage: 200 });
  const emailById = new Map(authUsers?.users.map((u) => [u.id, u.email ?? "—"]) ?? []);

  const rows: CaretakerRow[] = profiles.map((p) => ({
    ...p,
    email: emailById.get(p.id) ?? "—",
    details: detailsById.get(p.id) ?? null,
    activeAssignmentCount: assignmentCountById.get(p.id) ?? 0,
  }));

  return (
    <div className="space-y-6">
      <PageHeader title="Caretakers" description="Staff who manage day-to-day property and unit upkeep." />
      <CaretakersTable data={rows} assignmentOptions={assignmentOptions} />
    </div>
  );
}
