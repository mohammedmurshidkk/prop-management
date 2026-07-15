"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { SearchableSelect } from "@/components/searchable-select";
import { StatusBadge } from "@/components/status-badge";
import { formatAED, formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { AGREEMENT_STATUSES, agreementSchema, type AgreementValues } from "@/lib/validations/tenant";

export interface VacantUnitOption {
  id: string;
  unitName: string;
  propertyName: string | null;
}

interface AgreementRow {
  id: string;
  unitName: string;
  propertyName: string | null;
  start_date: string;
  end_date: string;
  rent_amount: number;
  status: string;
}

export function AgreementsPanel({ tenantId, vacantUnits }: { tenantId: string; vacantUnits: VacantUnitOption[] }) {
  const t = useTranslations("tenants");
  const [agreements, setAgreements] = React.useState<AgreementRow[] | null>(null);
  const [addOpen, setAddOpen] = React.useState(false);

  const load = React.useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("agreements")
      .select("id, start_date, end_date, rent_amount, status, units(name, properties(name))")
      .eq("tenant_id", tenantId)
      .order("created_at", { ascending: false });

    const rows = (data ?? []) as unknown as {
      id: string;
      start_date: string;
      end_date: string;
      rent_amount: number;
      status: string;
      units: { name: string; properties: { name: string } | null } | null;
    }[];

    setAgreements(
      rows.map((r) => ({
        id: r.id,
        unitName: r.units?.name ?? t("unitFallback"),
        propertyName: r.units?.properties?.name ?? null,
        start_date: r.start_date,
        end_date: r.end_date,
        rent_amount: r.rent_amount,
        status: r.status,
      })),
    );
  }, [tenantId, t]);

  React.useEffect(() => {
    load();
  }, [load]);

  if (!agreements) {
    return <Loader2 className="size-4 animate-spin text-muted-foreground" />;
  }

  return (
    <div className="space-y-3">
      {agreements.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("noAgreementsYet")}</p>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs text-muted-foreground">
              <tr>
                <th className="p-2 text-start font-medium">{t("columnUnit")}</th>
                <th className="p-2 text-start font-medium">{t("columnStartDate")}</th>
                <th className="p-2 text-start font-medium">{t("columnEndDate")}</th>
                <th className="p-2 text-start font-medium">{t("columnRent")}</th>
                <th className="p-2 text-start font-medium">{t("columnStatus")}</th>
              </tr>
            </thead>
            <tbody>
              {agreements.map((a) => (
                <tr key={a.id} className="border-t">
                  <td className="p-2">
                    {t("unitAssignmentLabel", { unit: a.unitName, property: a.propertyName ?? t("propertyFallback") })}
                  </td>
                  <td className="p-2">{formatDate(a.start_date)}</td>
                  <td className="p-2">{formatDate(a.end_date)}</td>
                  <td className="p-2">{formatAED(a.rent_amount)}</td>
                  <td className="p-2">
                    <StatusBadge status={a.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogTrigger asChild>
          <Button type="button" variant="outline" size="sm" disabled={vacantUnits.length === 0}>
            <Plus className="size-3.5" /> {t("addAgreement")}
          </Button>
        </DialogTrigger>
        <AddAgreementDialog
          tenantId={tenantId}
          vacantUnits={vacantUnits}
          onDone={() => {
            setAddOpen(false);
            load();
          }}
        />
      </Dialog>
      {vacantUnits.length === 0 && (
        <p className="text-xs text-muted-foreground">{t("noVacantUnits")}</p>
      )}
    </div>
  );
}

function AddAgreementDialog({
  tenantId,
  vacantUnits,
  onDone,
}: {
  tenantId: string;
  vacantUnits: VacantUnitOption[];
  onDone: () => void;
}) {
  const t = useTranslations("tenants");
  const tStatuses = useTranslations("statuses");
  const [loading, setLoading] = React.useState(false);
  const form = useForm<AgreementValues>({
    resolver: zodResolver(agreementSchema),
    defaultValues: {
      unit_id: "",
      start_date: "",
      end_date: "",
      rent_amount: "",
      deposit: "0",
      status: "active",
      notes: "",
    },
  });

  async function onSubmit(values: AgreementValues) {
    setLoading(true);
    const supabase = createClient();
    const payload = {
      tenant_id: tenantId,
      unit_id: values.unit_id,
      start_date: values.start_date,
      end_date: values.end_date,
      rent_amount: Number(values.rent_amount),
      deposit: Number(values.deposit),
      status: values.status,
      notes: values.notes || null,
    };

    const { error } = await supabase.from("agreements").insert(payload as never);
    if (error) {
      setLoading(false);
      toast.error(t("errorCreateAgreement"), { description: error.message });
      return;
    }

    const { error: unitError } = await supabase
      .from("units")
      .update({ status: "occupied" } as never)
      .eq("id", values.unit_id);
    setLoading(false);

    if (unitError) {
      toast.error(t("errorUnitStatusUpdate"), { description: unitError.message });
    } else {
      toast.success(t("toastAgreementCreated"));
    }
    form.reset();
    onDone();
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{t("addAgreementTitle")}</DialogTitle>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="unit_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fieldUnit")}</FormLabel>
                <SearchableSelect
                  value={field.value}
                  onChange={field.onChange}
                  placeholder={t("selectVacantUnit")}
                  options={vacantUnits.map((u) => ({
                    value: u.id,
                    label: t("unitAssignmentLabel", { unit: u.unitName, property: u.propertyName ?? t("propertyFallback") }),
                  }))}
                />
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="start_date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("fieldStartDate")}</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="end_date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("fieldEndDate")}</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="rent_amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("fieldRentAmount")}</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="deposit"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("fieldDeposit")}</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("columnStatus")}</FormLabel>
                <SearchableSelect
                  value={field.value}
                  onChange={field.onChange}
                  placeholder={t("selectStatus")}
                  options={AGREEMENT_STATUSES.map((s) => ({ value: s, label: tStatuses(s) }))}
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
                  <Textarea rows={2} placeholder={t("notesPlaceholder")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="size-4 animate-spin" />}
              {t("saveAgreement")}
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
}
