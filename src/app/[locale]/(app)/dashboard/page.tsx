import {
  AlarmClockCheck,
  Building2,
  CircleDollarSign,
  MessageSquareWarning,
  Sparkles,
  UserRound,
  Wallet,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { AIComingSoonCard } from "@/components/ai-coming-soon";
import { getDashboardStats } from "@/lib/data/dashboard";
import { formatAED } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();
  const stats = await getDashboardStats(supabase);
  const t = await getTranslations("dashboard");

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("description")} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={t("occupancyRate")}
          value={`${stats.occupancyRate}%`}
          sublabel={t("occupiedVacantOf", {
            occupied: stats.occupiedUnits,
            vacant: stats.vacantUnits,
            total: stats.totalUnits,
          })}
          icon={Building2}
        />
        <StatCard
          label={t("rentCollected")}
          value={formatAED(stats.rentPaidThisMonth)}
          sublabel={t("ofDue", { due: formatAED(stats.rentDueThisMonth) })}
          icon={Wallet}
          tone={stats.rentPaidThisMonth >= stats.rentDueThisMonth ? "success" : "warning"}
        />
        <StatCard
          label={t("unresolvedComplaints")}
          value={stats.openComplaints}
          sublabel={t("openOrInProgress")}
          icon={MessageSquareWarning}
          tone={stats.openComplaints > 0 ? "warning" : "success"}
        />
        <StatCard
          label={t("expiringAgreements")}
          value={stats.expiringSoon30}
          sublabel={t("withinDays", { d7: stats.expiringSoon7, d30: stats.expiringSoon30 })}
          icon={AlarmClockCheck}
          tone={stats.expiringSoon7 > 0 ? "destructive" : "default"}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t("activeProperties")} value={stats.totalProperties} icon={Building2} />
        <StatCard label={t("activeTenants")} value={stats.totalTenants} icon={UserRound} />
        <StatCard
          label={t("outstandingThisMonth")}
          value={formatAED(Math.max(stats.rentDueThisMonth - stats.rentPaidThisMonth, 0))}
          icon={CircleDollarSign}
          tone={stats.rentDueThisMonth - stats.rentPaidThisMonth > 0 ? "destructive" : "success"}
        />
        <AIComingSoonCard icon={Sparkles} title={t("aiInsightsTitle")} description={t("aiInsightsDescription")} />
      </div>
    </div>
  );
}
