import { FileStack, MessageCircle, Sparkles, TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { AIComingSoonCard } from "@/components/ai-coming-soon";

export default function RoadmapPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="AI Roadmap" description="What's coming next to this platform." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <AIComingSoonCard
          icon={FileStack}
          title="Document Auto-fill"
          description="Upload an Emirates ID, passport, or trade license and let AI pre-fill tenant and caretaker forms automatically."
        />
        <AIComingSoonCard
          icon={TrendingUp}
          title="AI Rent Suggestion"
          description="Get a suggested monthly rent for a unit based on nearby comparable units, size, and furnishings."
        />
        <AIComingSoonCard
          icon={Sparkles}
          title="AI Insights"
          description="Anomaly alerts on the dashboard — e.g. units with repeated late rent, or properties with rising complaint volume."
        />
        <AIComingSoonCard
          icon={MessageCircle}
          title="WhatsApp AI Assistant"
          description="Let tenants report complaints and ask questions over WhatsApp, with an AI assistant handling routine requests."
        />
      </div>
    </div>
  );
}
