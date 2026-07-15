"use client";

import * as React from "react";
import { useRouter } from "@/i18n/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { SearchableSelect } from "@/components/searchable-select";
import { StatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { COMPLAINT_STATUSES, complaintUpdateSchema, type ComplaintUpdateValues } from "@/lib/validations/complaint";
import type { ComplaintRow } from "@/lib/data/complaints";

interface ComplaintDetailDialogProps {
  complaint: ComplaintRow;
  caretakers: { id: string; full_name: string }[];
  onDone: () => void;
}

export function ComplaintDetailDialog({ complaint, caretakers, onDone }: ComplaintDetailDialogProps) {
  const router = useRouter();
  const t = useTranslations("complaints");
  const tStatuses = useTranslations("statuses");
  const [loading, setLoading] = React.useState(false);

  const form = useForm<ComplaintUpdateValues>({
    resolver: zodResolver(complaintUpdateSchema),
    defaultValues: {
      status: complaint.status,
      caretaker_id: complaint.caretaker_id ?? "",
      notes: complaint.notes ?? "",
    },
  });

  async function onSubmit(values: ComplaintUpdateValues) {
    setLoading(true);
    const supabase = createClient();
    const isResolvedLike = values.status === "resolved" || values.status === "closed";
    const payload = {
      status: values.status,
      caretaker_id: values.caretaker_id || null,
      notes: values.notes || null,
      resolved_on: isResolvedLike ? (complaint.resolved_on ?? new Date().toISOString()) : null,
    };

    const { error } = await supabase.from("complaints").update(payload as never).eq("id", complaint.id);
    setLoading(false);

    if (error) {
      toast.error(t("errorUpdateComplaint"), { description: error.message });
      return;
    }
    toast.success(t("toastUpdated"));
    onDone();
    router.refresh();
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{t("detailTitle")}</DialogTitle>
      </DialogHeader>

      <div className="space-y-1 rounded-lg border bg-muted/30 p-3 text-sm">
        <div className="flex items-center justify-between">
          <span className="font-medium">{complaint.propertyName}{complaint.unitName ? ` — ${complaint.unitName}` : ""}</span>
          <StatusBadge status={complaint.status} />
        </div>
        {complaint.tenantName && (
          <div className="text-muted-foreground">{t("reportedBy", { name: complaint.tenantName })}</div>
        )}
        <div className="text-muted-foreground">{t("reportedPrefix", { date: formatDate(complaint.reported_on) })}</div>
        <p className="pt-1">{complaint.description}</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fieldStatus")}</FormLabel>
                <SearchableSelect
                  value={field.value}
                  onChange={field.onChange}
                  placeholder={t("selectStatus")}
                  options={COMPLAINT_STATUSES.map((s) => ({ value: s, label: tStatuses(s) }))}
                />
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="caretaker_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fieldCaretaker")}</FormLabel>
                <SearchableSelect
                  value={field.value}
                  onChange={field.onChange}
                  placeholder={t("unassigned")}
                  options={caretakers.map((c) => ({ value: c.id, label: c.full_name }))}
                />
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fieldNotes")}</FormLabel>
                <FormControl>
                  <Textarea rows={3} placeholder={t("internalNotesPlaceholder")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="size-4 animate-spin" />}
              {t("saveChanges")}
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
}
