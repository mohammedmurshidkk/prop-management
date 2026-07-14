import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { TenantsTable } from "@/components/tenants/tenants-table";
import type { VacantUnitOption } from "@/components/tenants/agreements-panel";
import { getTenantRows } from "@/lib/data/tenants";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types/database";

export default async function TenantsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!data) redirect("/login");
  const me = data as Profile;

  const [rows, vacantUnitsRes] = await Promise.all([
    getTenantRows(supabase),
    supabase.from("units").select("id, name, properties(name)").eq("status", "vacant").order("name"),
  ]);

  const vacantUnitRows = (vacantUnitsRes.data ?? []) as unknown as {
    id: string;
    name: string;
    properties: { name: string } | null;
  }[];
  const vacantUnits: VacantUnitOption[] = vacantUnitRows.map((u) => ({
    id: u.id,
    label: `${u.name} — ${u.properties?.name ?? "—"}`,
  }));

  let propertyHolders: Profile[] = [];
  if (me.role === "super_admin") {
    const { data } = await supabase.from("profiles").select("*").eq("role", "admin").eq("status", "active");
    propertyHolders = (data as Profile[]) ?? [];
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Tenants" description="Tenants and their lease agreements." />
      <TenantsTable
        data={rows}
        currentUserId={user.id}
        isSuperAdmin={me.role === "super_admin"}
        propertyHolders={propertyHolders}
        vacantUnits={vacantUnits}
      />
    </div>
  );
}
