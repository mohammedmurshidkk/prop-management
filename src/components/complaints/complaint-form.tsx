"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { SearchableSelect } from "@/components/searchable-select";
import { createClient } from "@/lib/supabase/client";
import { complaintCreateSchema, type ComplaintCreateValues } from "@/lib/validations/complaint";

interface ComplaintFormProps {
  properties: { id: string; name: string }[];
  units: { id: string; name: string; property_id: string }[];
  tenants: { id: string; name: string }[];
  onDone: () => void;
}

export function ComplaintForm({ properties, units, tenants, onDone }: ComplaintFormProps) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  const form = useForm<ComplaintCreateValues>({
    resolver: zodResolver(complaintCreateSchema),
    defaultValues: { property_id: "", unit_id: "", tenant_id: "", description: "" },
  });

  const propertyId = form.watch("property_id");
  const unitsForProperty = units.filter((u) => u.property_id === propertyId);

  async function onSubmit(values: ComplaintCreateValues) {
    setLoading(true);
    const supabase = createClient();
    const payload = {
      property_id: values.property_id,
      unit_id: values.unit_id || null,
      tenant_id: values.tenant_id || null,
      description: values.description,
      status: "open",
    };

    const { error } = await supabase.from("complaints").insert(payload as never);
    setLoading(false);

    if (error) {
      toast.error("Couldn't log complaint", { description: error.message });
      return;
    }
    toast.success("Complaint logged");
    form.reset();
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
                onChange={(v) => {
                  field.onChange(v);
                  form.setValue("unit_id", "");
                }}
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
            name="unit_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Unit</FormLabel>
                <SearchableSelect
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Optional"
                  disabled={!propertyId}
                  options={unitsForProperty.map((u) => ({ value: u.id, label: u.name }))}
                />
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="tenant_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tenant</FormLabel>
                <SearchableSelect
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Optional"
                  options={tenants.map((t) => ({ value: t.id, label: t.name }))}
                />
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea rows={4} placeholder="What's the issue?" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="submit" disabled={loading}>
            {loading && <Loader2 className="size-4 animate-spin" />}
            Log Complaint
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
