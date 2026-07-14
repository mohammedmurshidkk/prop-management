"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { SearchableSelect } from "@/components/searchable-select";
import { AIComingSoonBadge } from "@/components/ai-coming-soon";
import { createClient } from "@/lib/supabase/client";
import { FURNISHING_OPTIONS, UNIT_STATUSES, unitSchema, type UnitValues } from "@/lib/validations/unit";
import type { Unit } from "@/lib/types/database";

interface UnitFormProps {
  properties: { id: string; name: string }[];
  unit?: Unit;
  defaultPropertyId?: string;
  onDone: () => void;
}

export function UnitForm({ properties, unit, defaultPropertyId, onDone }: UnitFormProps) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  const form = useForm<UnitValues>({
    resolver: zodResolver(unitSchema),
    defaultValues: {
      property_id: unit?.property_id ?? defaultPropertyId ?? "",
      name: unit?.name ?? "",
      unit_no: unit?.unit_no ?? "",
      floor: unit?.floor ?? "",
      size_sqft: unit?.size_sqft != null ? String(unit.size_sqft) : "",
      rent_monthly: unit?.rent_monthly != null ? String(unit.rent_monthly) : "0",
      deposit_amount: unit?.deposit_amount != null ? String(unit.deposit_amount) : "0",
      furnishings: unit?.furnishings ?? [],
      status: unit?.status ?? "vacant",
    },
  });

  async function onSubmit(values: UnitValues) {
    setLoading(true);
    const supabase = createClient();
    const payload = {
      property_id: values.property_id,
      name: values.name,
      unit_no: values.unit_no || null,
      floor: values.floor || null,
      size_sqft: values.size_sqft === "" || values.size_sqft == null ? null : Number(values.size_sqft),
      rent_monthly: Number(values.rent_monthly),
      deposit_amount: Number(values.deposit_amount),
      furnishings: values.furnishings,
      status: values.status,
    };

    const { error } = unit
      ? await supabase.from("units").update(payload as never).eq("id", unit.id)
      : await supabase.from("units").insert(payload as never);

    setLoading(false);

    if (error) {
      toast.error("Couldn't save unit", { description: error.message });
      return;
    }
    toast.success(unit ? "Unit updated" : "Unit created");
    onDone();
    router.refresh();
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="property_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Property</FormLabel>
              <SearchableSelect
                value={field.value}
                onChange={field.onChange}
                placeholder="Select property…"
                options={properties.map((p) => ({ value: p.id, label: p.name }))}
              />
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Unit Name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. 12B" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="unit_no"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Unit No.</FormLabel>
                <FormControl>
                  <Input placeholder="Optional" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="floor"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Floor / Block</FormLabel>
                <FormControl>
                  <Input placeholder="Optional" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="size_sqft"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Size (sqft)</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="Optional" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="rent_monthly"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center gap-2">
                  <FormLabel>Monthly Rent (AED)</FormLabel>
                  <AIComingSoonBadge label="AI rent price suggestion based on nearby units — coming soon" />
                </div>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="deposit_amount"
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
                onChange={(v) => field.onChange(v)}
                placeholder="Select status…"
                options={UNIT_STATUSES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))}
              />
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="furnishings"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Furnishings</FormLabel>
              <div className="grid grid-cols-2 gap-2 rounded-lg border p-3">
                {FURNISHING_OPTIONS.map((option) => {
                  const checked = field.value.includes(option);
                  return (
                    <label key={option} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(value) => {
                          field.onChange(
                            value ? [...field.value, option] : field.value.filter((v) => v !== option),
                          );
                        }}
                      />
                      {option}
                    </label>
                  );
                })}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="submit" disabled={loading}>
            {loading && <Loader2 className="size-4 animate-spin" />}
            {unit ? "Save changes" : "Save Unit"}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
