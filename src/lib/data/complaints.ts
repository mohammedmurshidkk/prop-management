import type { SupabaseClient } from "@supabase/supabase-js";
import type { Complaint, Database } from "@/lib/types/database";

export interface ComplaintRow extends Complaint {
  propertyName: string;
  unitName: string | null;
  tenantName: string | null;
  caretakerName: string | null;
}

export async function getComplaintRows(supabase: SupabaseClient<Database>): Promise<ComplaintRow[]> {
  const { data } = await supabase
    .from("complaints")
    .select("*, properties(name), units(name), tenants(name), profiles(full_name)")
    .order("reported_on", { ascending: false });

  const rows = (data ?? []) as unknown as (Complaint & {
    properties: { name: string } | null;
    units: { name: string } | null;
    tenants: { name: string } | null;
    profiles: { full_name: string } | null;
  })[];

  return rows.map(({ properties, units, tenants, profiles, ...complaint }) => ({
    ...complaint,
    propertyName: properties?.name ?? "—",
    unitName: units?.name ?? null,
    tenantName: tenants?.name ?? null,
    caretakerName: profiles?.full_name ?? null,
  }));
}
