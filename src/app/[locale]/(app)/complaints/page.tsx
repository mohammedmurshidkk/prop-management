import { getLocale, getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { PageHeader } from "@/components/page-header";
import { ComplaintsTable } from "@/components/complaints/complaints-table";
import { getComplaintRows } from "@/lib/data/complaints";
import { createClient } from "@/lib/supabase/server";

export default async function ComplaintsPage() {
  const supabase = await createClient();
  const locale = await getLocale();
  const t = await getTranslations("complaints");
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect({ href: "/login", locale });
    return;
  }

  const [rows, propertiesRes, unitsRes, tenantsRes, caretakersRes] = await Promise.all([
    getComplaintRows(supabase),
    supabase.from("properties").select("id, name").order("name"),
    supabase.from("units").select("id, name, property_id").order("name"),
    supabase.from("tenants").select("id, name").eq("status", "active").order("name"),
    supabase.from("profiles").select("id, full_name").eq("role", "caretaker").eq("status", "active").order("full_name"),
  ]);

  const properties = propertiesRes.data ?? [];
  const units = unitsRes.data ?? [];
  const tenants = tenantsRes.data ?? [];
  const caretakers = caretakersRes.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("description")} />
      <ComplaintsTable data={rows} properties={properties} units={units} tenants={tenants} caretakers={caretakers} />
    </div>
  );
}
