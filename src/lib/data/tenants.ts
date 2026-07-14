import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tenant } from "@/lib/types/database";

export interface TenantRow extends Tenant {
  activeAgreementCount: number;
}

export async function getTenantRows(supabase: SupabaseClient<Database>): Promise<TenantRow[]> {
  const { data: tenants } = await supabase.from("tenants").select("*").order("created_at", { ascending: false });
  const rows = (tenants ?? []) as unknown as Tenant[];
  if (rows.length === 0) return [];

  const ids = rows.map((t) => t.id);
  const { data: agreements } = await supabase
    .from("agreements")
    .select("tenant_id")
    .in("tenant_id", ids)
    .eq("status", "active");

  const agreementRows = (agreements ?? []) as unknown as { tenant_id: string }[];
  const countByTenant = new Map<string, number>();
  for (const a of agreementRows) {
    countByTenant.set(a.tenant_id, (countByTenant.get(a.tenant_id) ?? 0) + 1);
  }

  return rows.map((tenant) => ({
    ...tenant,
    activeAgreementCount: countByTenant.get(tenant.id) ?? 0,
  }));
}
