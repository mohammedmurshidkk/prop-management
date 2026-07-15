import { getLocale, getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { PageHeader } from "@/components/page-header";
import { TenantsTable } from "@/components/tenants/tenants-table";
import type { VacantUnitOption } from "@/components/tenants/agreements-panel";
import { getTenantRows } from "@/lib/data/tenants";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types/database";

export default async function TenantsPage() {
  const supabase = await createClient();
  const locale = await getLocale();
  const t = await getTranslations("tenants");
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect({ href: "/login", locale });
    return;
  }

  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!data) {
    redirect({ href: "/login", locale });
    return;
  }
  const me = data as unknown as Profile;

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
    unitName: u.name,
    propertyName: u.properties?.name ?? null,
  }));

  let propertyHolders: Profile[] = [];
  if (me.role === "super_admin") {
    const { data } = await supabase.from("profiles").select("*").eq("role", "admin").eq("status", "active");
    propertyHolders = (data as Profile[]) ?? [];
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("description")} />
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
