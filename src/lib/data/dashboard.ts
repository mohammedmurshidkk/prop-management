import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/types/database";

export interface DashboardStats {
  totalUnits: number;
  occupiedUnits: number;
  vacantUnits: number;
  occupancyRate: number;
  rentDueThisMonth: number;
  rentPaidThisMonth: number;
  openComplaints: number;
  expiringSoon7: number;
  expiringSoon30: number;
  totalProperties: number;
  totalTenants: number;
}

export async function getDashboardStats(supabase: SupabaseClient<Database>): Promise<DashboardStats> {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const in7 = new Date(now);
  in7.setDate(in7.getDate() + 7);
  const in30 = new Date(now);
  in30.setDate(in30.getDate() + 30);

  const [unitsRes, rentRes, complaintsRes, agreementsRes, propertiesRes, tenantsRes] = await Promise.all([
    supabase.from("units").select("status"),
    supabase.from("rent_payments").select("amount_due, amount_paid").eq("month", month).eq("year", year),
    supabase.from("complaints").select("id", { count: "exact", head: true }).in("status", ["open", "in_progress"]),
    supabase.from("agreements").select("end_date").eq("status", "active"),
    supabase.from("properties").select("id", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("tenants").select("id", { count: "exact", head: true }).eq("status", "active"),
  ]);

  const units = (unitsRes.data ?? []) as unknown as { status: string }[];
  const totalUnits = units.length;
  const occupiedUnits = units.filter((u) => u.status === "occupied").length;
  const vacantUnits = units.filter((u) => u.status === "vacant").length;

  const rentRows = (rentRes.data ?? []) as unknown as { amount_due: number; amount_paid: number }[];
  const rentDueThisMonth = rentRows.reduce((sum, r) => sum + Number(r.amount_due), 0);
  const rentPaidThisMonth = rentRows.reduce((sum, r) => sum + Number(r.amount_paid), 0);

  const agreements = (agreementsRes.data ?? []) as unknown as { end_date: string }[];
  const expiringSoon7 = agreements.filter((a) => new Date(a.end_date) <= in7 && new Date(a.end_date) >= now).length;
  const expiringSoon30 = agreements.filter((a) => new Date(a.end_date) <= in30 && new Date(a.end_date) >= now).length;

  return {
    totalUnits,
    occupiedUnits,
    vacantUnits,
    occupancyRate: totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0,
    rentDueThisMonth,
    rentPaidThisMonth,
    openComplaints: complaintsRes.count ?? 0,
    expiringSoon7,
    expiringSoon30,
    totalProperties: propertiesRes.count ?? 0,
    totalTenants: tenantsRes.count ?? 0,
  };
}
