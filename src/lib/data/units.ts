import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Unit } from "@/lib/types/database";

export interface UnitRow extends Unit {
  propertyName: string;
}

export async function getUnitRows(supabase: SupabaseClient<Database>): Promise<UnitRow[]> {
  const { data } = await supabase
    .from("units")
    .select("*, properties(name)")
    .order("created_at", { ascending: false });

  const rows = (data ?? []) as unknown as (Unit & { properties: { name: string } | null })[];

  return rows.map(({ properties, ...unit }) => ({
    ...unit,
    propertyName: properties?.name ?? "—",
  }));
}
