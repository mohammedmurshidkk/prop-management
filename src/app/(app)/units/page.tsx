import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { UnitsTable } from "@/components/units/units-table";
import { getUnitRows } from "@/lib/data/units";
import { createClient } from "@/lib/supabase/server";

export default async function UnitsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [rows, propertiesRes] = await Promise.all([
    getUnitRows(supabase),
    supabase.from("properties").select("id, name").order("name"),
  ]);

  const properties = propertiesRes.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader title="Units" description="Individual units across your properties." />
      <UnitsTable data={rows} properties={properties} />
    </div>
  );
}
