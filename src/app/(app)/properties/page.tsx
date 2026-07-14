import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { PropertiesTable } from "@/components/properties/properties-table";
import { getPropertyRows } from "@/lib/data/properties";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types/database";

export default async function PropertiesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!data) redirect("/login");
  const me = data as Profile;

  const rows = await getPropertyRows(supabase);

  let propertyHolders: Profile[] = [];
  if (me.role === "super_admin") {
    const { data } = await supabase.from("profiles").select("*").eq("role", "admin").eq("status", "active");
    propertyHolders = (data as Profile[]) ?? [];
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Properties" description="Buildings and premises in your portfolio." />
      <PropertiesTable
        data={rows}
        currentUserId={user.id}
        isSuperAdmin={me.role === "super_admin"}
        propertyHolders={propertyHolders}
      />
    </div>
  );
}
