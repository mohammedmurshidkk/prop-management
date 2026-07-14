import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Property } from "@/lib/types/database";

export interface PropertyRow extends Property {
  totalUnits: number;
  occupiedUnits: number;
  vacantUnits: number;
  caretakerName: string | null;
}

export async function getPropertyRows(supabase: SupabaseClient<Database>): Promise<PropertyRow[]> {
  const { data: properties } = await supabase.from("properties").select("*").order("created_at", { ascending: false });
  const rows = (properties ?? []) as unknown as Property[];
  if (rows.length === 0) return [];

  const propertyIds = rows.map((p) => p.id);

  const [unitsRes, assignmentsRes] = await Promise.all([
    supabase.from("units").select("property_id, status").in("property_id", propertyIds),
    supabase
      .from("caretaker_assignments")
      .select("property_id, caretaker_id, profiles(full_name)")
      .in("property_id", propertyIds)
      .eq("active", true)
      .not("property_id", "is", null),
  ]);

  const units = (unitsRes.data ?? []) as unknown as { property_id: string; status: string }[];
  const assignments = (assignmentsRes.data ?? []) as unknown as {
    property_id: string;
    caretaker_id: string;
    profiles: { full_name: string } | null;
  }[];

  const caretakerByProperty = new Map<string, string>();
  for (const a of assignments) {
    if (a.property_id && !caretakerByProperty.has(a.property_id) && a.profiles?.full_name) {
      caretakerByProperty.set(a.property_id, a.profiles.full_name);
    }
  }

  return rows.map((property) => {
    const propertyUnits = units.filter((u) => u.property_id === property.id);
    return {
      ...property,
      totalUnits: propertyUnits.length,
      occupiedUnits: propertyUnits.filter((u) => u.status === "occupied").length,
      vacantUnits: propertyUnits.filter((u) => u.status === "vacant").length,
      caretakerName: caretakerByProperty.get(property.id) ?? null,
    };
  });
}
