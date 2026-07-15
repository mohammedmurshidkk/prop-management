import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  active: "bg-success/15 text-success border-success/30",
  paid: "bg-success/15 text-success border-success/30",
  resolved: "bg-success/15 text-success border-success/30",
  closed: "bg-success/15 text-success border-success/30",
  occupied: "bg-success/15 text-success border-success/30",

  pending: "bg-warning/15 text-warning border-warning/30",
  invitation_sent: "bg-warning/15 text-warning border-warning/30",
  partial: "bg-warning/15 text-warning border-warning/30",
  in_progress: "bg-warning/15 text-warning border-warning/30",
  draft: "bg-warning/15 text-warning border-warning/30",
  due: "bg-warning/15 text-warning border-warning/30",

  inactive: "bg-muted text-muted-foreground border-border",
  vacant: "bg-accent text-accent-foreground border-accent",
  expired: "bg-muted text-muted-foreground border-border",

  rejected: "bg-destructive/10 text-destructive border-destructive/30",
  overdue: "bg-destructive/10 text-destructive border-destructive/30",
  open: "bg-destructive/10 text-destructive border-destructive/30",
  terminated: "bg-destructive/10 text-destructive border-destructive/30",
};

function toLabel(status: string) {
  return status
    .split("_")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const t = useTranslations("statuses");
  const label = t.has(status) ? t(status) : toLabel(status);

  return (
    <Badge
      variant="outline"
      className={cn("capitalize font-medium", STATUS_STYLES[status] ?? "bg-muted text-muted-foreground", className)}
    >
      {label}
    </Badge>
  );
}
