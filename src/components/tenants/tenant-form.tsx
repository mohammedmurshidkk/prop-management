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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { SearchableSelect } from "@/components/searchable-select";
import { ID_DOC_LABELS } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { tenantSchema, type TenantValues } from "@/lib/validations/tenant";
import type { Profile, Tenant } from "@/lib/types/database";

interface TenantFormProps {
  currentUserId: string;
  isSuperAdmin: boolean;
  propertyHolders: Profile[];
  tenant?: Tenant;
  onDone: () => void;
}

export function TenantForm({ currentUserId, isSuperAdmin, propertyHolders, tenant, onDone }: TenantFormProps) {
  const router = useRouter();
  const t = useTranslations("tenants");
  const tCommon = useTranslations("common");
  const tIdDocTypes = useTranslations("idDocTypes");
  const [loading, setLoading] = React.useState(false);

  const form = useForm<TenantValues>({
    resolver: zodResolver(tenantSchema),
    defaultValues: {
      name: tenant?.name ?? "",
      organization_name: tenant?.organization_name ?? "",
      phone: tenant?.phone ?? "",
      email: tenant?.email ?? "",
      purpose: tenant?.purpose ?? "",
      id_doc_type: tenant?.id_doc_type ?? undefined,
      id_doc_number: tenant?.id_doc_number ?? "",
      admin_id: tenant?.admin_id ?? currentUserId,
    },
  });

  async function onSubmit(values: TenantValues) {
    setLoading(true);
    const supabase = createClient();
    const payload = {
      name: values.name,
      organization_name: values.organization_name || null,
      phone: values.phone,
      email: values.email || null,
      purpose: values.purpose || null,
      id_doc_type: values.id_doc_type || null,
      id_doc_number: values.id_doc_number || null,
      admin_id: values.admin_id || currentUserId,
    };

    const { error } = tenant
      ? await supabase.from("tenants").update(payload as never).eq("id", tenant.id)
      : await supabase.from("tenants").insert(payload as never);

    setLoading(false);

    if (error) {
      toast.error(t("errorSaveTenant"), { description: error.message });
      return;
    }
    toast.success(tenant ? t("toastUpdated") : t("toastCreated"));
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
        <div className="grid grid-cols-2 gap-4">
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
            name="organization_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fieldOrganization")}</FormLabel>
                <FormControl>
                  <Input placeholder={tCommon("optional")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fieldPhone")}</FormLabel>
                <FormControl>
                  <Input placeholder={t("phonePlaceholder")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fieldEmail")}</FormLabel>
                <FormControl>
                  <Input type="email" placeholder={tCommon("optional")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="purpose"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("fieldPurpose")}</FormLabel>
              <FormControl>
                <Input placeholder={t("purposePlaceholder")} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="id_doc_type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fieldIdDoc")}</FormLabel>
                <SearchableSelect
                  value={field.value}
                  onChange={field.onChange}
                  placeholder={t("selectIdDocType")}
                  options={Object.keys(ID_DOC_LABELS).map((value) => ({ value, label: tIdDocTypes(value) }))}
                />
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="id_doc_number"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fieldIdDocNumber")}</FormLabel>
                <FormControl>
                  <Input placeholder={tCommon("optional")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <DialogFooter>
          <Button type="submit" disabled={loading}>
            {loading && <Loader2 className="size-4 animate-spin" />}
            {tenant ? t("saveChanges") : t("saveTenant")}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
