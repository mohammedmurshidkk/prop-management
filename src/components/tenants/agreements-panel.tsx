"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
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
  label: string;
}

interface AgreementRow {
  id: string;
  unitLabel: string;
  start_date: string;
  end_date: string;
  rent_amount: number;
  status: string;
}

export function AgreementsPanel({ tenantId, vacantUnits }: { tenantId: string; vacantUnits: VacantUnitOption[] }) {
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
        unitLabel: `${r.units?.name ?? "Unit"} — ${r.units?.properties?.name ?? "—"}`,
        start_date: r.start_date,
        end_date: r.end_date,
        rent_amount: r.rent_amount,
        status: r.status,
      })),
    );
  }, [tenantId]);

  React.useEffect(() => {
    load();
  }, [load]);

  if (!agreements) {
    return <Loader2 className="size-4 animate-spin text-muted-foreground" />;
  }

  return (
    <div className="space-y-3">
      {agreements.length === 0 ? (
        <p className="text-sm text-muted-foreground">No agreements yet.</p>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs text-muted-foreground">
              <tr>
                <th className="p-2 text-left font-medium">Unit</th>
                <th className="p-2 text-left font-medium">Start</th>
                <th className="p-2 text-left font-medium">End</th>
                <th className="p-2 text-left font-medium">Rent</th>
                <th className="p-2 text-left font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {agreements.map((a) => (
                <tr key={a.id} className="border-t">
                  <td className="p-2">{a.unitLabel}</td>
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
            <Plus className="size-3.5" /> Add Agreement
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
        <p className="text-xs text-muted-foreground">No vacant units available to assign right now.</p>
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
      toast.error("Couldn't create agreement", { description: error.message });
      return;
    }

    const { error: unitError } = await supabase
      .from("units")
      .update({ status: "occupied" } as never)
      .eq("id", values.unit_id);
    setLoading(false);

    if (unitError) {
      toast.error("Agreement saved, but couldn't update unit status", { description: unitError.message });
    } else {
      toast.success("Agreement created");
    }
    form.reset();
    onDone();
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Add Agreement</DialogTitle>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="unit_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Unit</FormLabel>
                <SearchableSelect
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Select a vacant unit…"
                  options={vacantUnits.map((u) => ({ value: u.id, label: u.label }))}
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
                  <FormLabel>Start Date</FormLabel>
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
                  <FormLabel>End Date</FormLabel>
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
                  <FormLabel>Rent (AED)</FormLabel>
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
                  <FormLabel>Deposit (AED)</FormLabel>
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
                <FormLabel>Status</FormLabel>
                <SearchableSelect
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Select status…"
                  options={AGREEMENT_STATUSES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))}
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
                <FormLabel>Notes</FormLabel>
                <FormControl>
                  <Textarea rows={2} placeholder="Optional" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="size-4 animate-spin" />}
              Save Agreement
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
}
