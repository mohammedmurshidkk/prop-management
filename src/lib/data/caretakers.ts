import type { SupabaseClient } from "@supabase/supabase-js";
import type { CaretakerDetails, Database, Profile } from "@/lib/types/database";

export interface CaretakerRow extends Profile {
  email: string;
  details: CaretakerDetails | null;
  activeAssignmentCount: number;
}

interface CaretakerProfilesResult {
  profiles: Profile[];
  detailsById: Map<string, CaretakerDetails>;
  assignmentCountById: Map<string, number>;
}

export async function getCaretakerProfiles(supabase: SupabaseClient<Database>): Promise<CaretakerProfilesResult> {
  const { data: profiles } = await supabase
    .from("profiles")
    .select("*")
    .eq("role", "caretaker")
    .order("created_at", { ascending: false });

  const rows = (profiles ?? []) as Profile[];
  if (rows.length === 0) return { profiles: rows, detailsById: new Map(), assignmentCountById: new Map() };

  const ids = rows.map((r) => r.id);
  const [detailsRes, assignmentsRes] = await Promise.all([
    supabase.from("caretaker_details").select("*").in("profile_id", ids),
    supabase.from("caretaker_assignments").select("caretaker_id").in("caretaker_id", ids).eq("active", true),
  ]);

  const detailsById = new Map(
    ((detailsRes.data ?? []) as CaretakerDetails[]).map((d) => [d.profile_id, d]),
  );
  const assignmentCountById = new Map<string, number>();
  for (const a of (assignmentsRes.data ?? []) as { caretaker_id: string }[]) {
    assignmentCountById.set(a.caretaker_id, (assignmentCountById.get(a.caretaker_id) ?? 0) + 1);
  }

  return { profiles: rows, detailsById, assignmentCountById };
}

export interface AssignmentOption {
  id: string;
  propertyId: string | null;
  unitId: string | null;
  propertyName: string | null;
  unitName: string | null;
}

export async function getAssignmentOptions(supabase: SupabaseClient<Database>): Promise<AssignmentOption[]> {
  const [propertiesRes, unitsRes] = await Promise.all([
    supabase.from("properties").select("id, name").order("name"),
    supabase.from("units").select("id, name, property_id, properties(name)").order("name"),
  ]);

  const propertyRows = (propertiesRes.data ?? []) as unknown as { id: string; name: string }[];
  const propertyOptions: AssignmentOption[] = propertyRows.map((p) => ({
    id: `property:${p.id}`,
    propertyId: p.id,
    unitId: null,
    propertyName: p.name,
    unitName: null,
  }));

  const unitRows = (unitsRes.data ?? []) as unknown as { id: string; name: string; property_id: string; properties: { name: string } | null }[];
  const unitOptions: AssignmentOption[] = unitRows.map((u) => ({
    id: `unit:${u.id}`,
    propertyId: null,
    unitId: u.id,
    propertyName: u.properties?.name ?? null,
    unitName: u.name,
  }));

  return [...propertyOptions, ...unitOptions];
}
