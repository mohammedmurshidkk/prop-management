"use client";

import * as React from "react";
import { useRouter } from "@/i18n/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { SearchableSelect } from "@/components/searchable-select";
import { EMIRATE_LABELS } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { propertySchema, type PropertyValues } from "@/lib/validations/property";
import type { Profile, Property } from "@/lib/types/database";

interface PropertyFormProps {
  currentUserId: string;
  isSuperAdmin: boolean;
  propertyHolders: Profile[];
  property?: Property;
  onDone: () => void;
}

export function PropertyForm({ currentUserId, isSuperAdmin, propertyHolders, property, onDone }: PropertyFormProps) {
  const router = useRouter();
  const t = useTranslations("properties");
  const tEmirates = useTranslations("emirates");
  const [loading, setLoading] = React.useState(false);

  const form = useForm<PropertyValues>({
    resolver: zodResolver(propertySchema),
    defaultValues: {
      name: property?.name ?? "",
      address: property?.address ?? "",
      emirate: property?.emirate ?? "dubai",
      description: property?.description ?? "",
      amenities: property?.amenities ?? "",
      admin_id: property?.admin_id ?? currentUserId,
    },
  });

  async function onSubmit(values: PropertyValues) {
    setLoading(true);
    const supabase = createClient();
    const payload = {
      name: values.name,
      address: values.address,
      emirate: values.emirate,
      description: values.description || null,
      amenities: values.amenities || null,
      admin_id: values.admin_id || currentUserId,
    };

    const { error } = property
      ? await supabase.from("properties").update(payload as never).eq("id", property.id)
      : await supabase.from("properties").insert({ ...payload, created_by: currentUserId } as never);

    setLoading(false);

    if (error) {
      toast.error(t("errorSaveProperty"), { description: error.message });
      return;
    }
    toast.success(property ? t("toastUpdated") : t("toastCreated"));
    onDone();
    router.refresh();
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        {isSuperAdmin && (
          <FormField
            control={form.control}
            name="admin_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fieldOwner")}</FormLabel>
                <SearchableSelect
                  value={field.value}
                  onChange={field.onChange}
                  placeholder={t("assignOwnerPlaceholder")}
                  options={propertyHolders.map((holder) => ({ value: holder.id, label: holder.full_name }))}
                />
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("fieldName")}</FormLabel>
              <FormControl>
                <Input placeholder={t("namePlaceholder")} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="address"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("fieldAddress")}</FormLabel>
              <FormControl>
                <Input placeholder={t("addressPlaceholder")} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="emirate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("fieldEmirate")}</FormLabel>
              <SearchableSelect
                value={field.value}
                onChange={field.onChange}
                placeholder={t("selectEmirate")}
                options={Object.keys(EMIRATE_LABELS).map((value) => ({ value, label: tEmirates(value) }))}
              />
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("fieldDescription")}</FormLabel>
              <FormControl>
                <Textarea rows={3} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="amenities"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("fieldAmenities")}</FormLabel>
              <FormControl>
                <Textarea rows={2} placeholder={t("amenitiesPlaceholder")} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="submit" disabled={loading}>
            {loading && <Loader2 className="size-4 animate-spin" />}
            {property ? t("saveChanges") : t("saveProperty")}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
