import { FileStack, MessageCircle, Sparkles, TrendingUp } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/page-header";
import { AIComingSoonCard } from "@/components/ai-coming-soon";

export default async function RoadmapPage() {
  const t = await getTranslations("roadmap");

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("description")} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <AIComingSoonCard icon={FileStack} title={t("docAutofillTitle")} description={t("docAutofillDescription")} />
        <AIComingSoonCard
          icon={TrendingUp}
          title={t("rentSuggestionTitle")}
          description={t("rentSuggestionDescription")}
        />
        <AIComingSoonCard icon={Sparkles} title={t("insightsTitle")} description={t("insightsDescription")} />
        <AIComingSoonCard icon={MessageCircle} title={t("whatsappTitle")} description={t("whatsappDescription")} />
      </div>
    </div>
  );
}
