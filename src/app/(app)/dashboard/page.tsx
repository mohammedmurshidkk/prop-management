import {
  AlarmClockCheck,
  Building2,
  CircleDollarSign,
  MessageSquareWarning,
  Sparkles,
  UserRound,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { AIComingSoonCard } from "@/components/ai-coming-soon";
import { getDashboardStats } from "@/lib/data/dashboard";
import { formatAED } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();
  const stats = await getDashboardStats(supabase);

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description="A live snapshot of your portfolio." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Occupancy rate"
          value={`${stats.occupancyRate}%`}
          sublabel={`${stats.occupiedUnits} occupied · ${stats.vacantUnits} vacant of ${stats.totalUnits} units`}
          icon={Building2}
        />
        <StatCard
          label="Rent collected (this month)"
          value={formatAED(stats.rentPaidThisMonth)}
          sublabel={`of ${formatAED(stats.rentDueThisMonth)} due`}
          icon={Wallet}
          tone={stats.rentPaidThisMonth >= stats.rentDueThisMonth ? "success" : "warning"}
        />
        <StatCard
          label="Unresolved complaints"
          value={stats.openComplaints}
          sublabel="Open or in progress"
          icon={MessageSquareWarning}
          tone={stats.openComplaints > 0 ? "warning" : "success"}
        />
        <StatCard
          label="Agreements expiring"
          value={stats.expiringSoon30}
          sublabel={`${stats.expiringSoon7} within 7 days · ${stats.expiringSoon30} within 30 days`}
          icon={AlarmClockCheck}
          tone={stats.expiringSoon7 > 0 ? "destructive" : "default"}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active properties" value={stats.totalProperties} icon={Building2} />
        <StatCard label="Active tenants" value={stats.totalTenants} icon={UserRound} />
        <StatCard
          label="Outstanding this month"
          value={formatAED(Math.max(stats.rentDueThisMonth - stats.rentPaidThisMonth, 0))}
          icon={CircleDollarSign}
          tone={stats.rentDueThisMonth - stats.rentPaidThisMonth > 0 ? "destructive" : "success"}
        />
        <AIComingSoonCard
          icon={Sparkles}
          title="AI Insights"
          description="Anomaly alerts — e.g. units with repeated late rent, or properties with rising complaint volume."
        />
      </div>
    </div>
  );
}
