import { getLocale, getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { PageHeader } from "@/components/page-header";
import { PropertyHoldersTable, type PropertyHolderRow } from "@/components/property-holders/property-holders-table";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/lib/types/database";

export default async function PropertyHoldersPage() {
  const supabase = await createClient();
  const locale = await getLocale();
  const t = await getTranslations("propertyHolders");
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect({ href: "/login", locale });
    return;
  }

  const { data: meData } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  const me = meData as { role: string } | null;
  if (me?.role !== "super_admin") redirect({ href: "/dashboard", locale });

  const { data: profiles } = await supabase
    .from("profiles")
    .select("*")
    .eq("role", "admin")
    .order("created_at", { ascending: false });

  const admin = createAdminClient();
  const { data: authUsers } = await admin.auth.admin.listUsers({ perPage: 200 });
  const emailById = new Map(authUsers?.users.map((u) => [u.id, u.email ?? "—"]) ?? []);

  const rows: PropertyHolderRow[] = ((profiles as Profile[]) ?? []).map((p) => ({
    ...p,
    email: emailById.get(p.id) ?? "—",
  }));

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("description")} />
      <PropertyHoldersTable data={rows} />
    </div>
  );
}
