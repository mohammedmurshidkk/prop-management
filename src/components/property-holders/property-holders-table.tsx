"use client";

import * as React from "react";
import { useRouter } from "@/i18n/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2, MoreHorizontal, Plus, Send } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { initials } from "@/lib/format";
import {
  propertyHolderCreateSchema,
  propertyHolderEditSchema,
  type PropertyHolderCreateValues,
  type PropertyHolderEditValues,
} from "@/lib/validations/property-holder";
import type { Profile } from "@/lib/types/database";

export interface PropertyHolderRow extends Profile {
  email: string;
}

export function PropertyHoldersTable({ data }: { data: PropertyHolderRow[] }) {
  const router = useRouter();
  const t = useTranslations("propertyHolders");
  const tCommon = useTranslations("common");
  const tStatuses = useTranslations("statuses");
  const [addOpen, setAddOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<PropertyHolderRow | null>(null);
  const [confirmTarget, setConfirmTarget] = React.useState<
    { row: PropertyHolderRow; action: "activate" | "deactivate" } | null
  >(null);
  const [confirmLoading, setConfirmLoading] = React.useState(false);

  async function toggleStatus(row: PropertyHolderRow, nextStatus: "active" | "inactive") {
    setConfirmLoading(true);
    const res = await fetch(`/api/property-holders/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    setConfirmLoading(false);
    setConfirmTarget(null);

    if (!res.ok) {
      toast.error(t("errorUpdateStatus"));
      return;
    }
    toast.success(nextStatus === "active" ? t("toastActivated") : t("toastDeactivated"));
    router.refresh();
  }

  async function resendInvite(row: PropertyHolderRow) {
    const res = await fetch(`/api/property-holders/${row.id}/resend`, { method: "POST" });
    if (!res.ok) {
      toast.error(t("errorResendInvite"));
      return;
    }
    toast.success(t("toastInviteResent"));
    router.refresh();
  }

  const columns: DataTableColumn<PropertyHolderRow>[] = [
    {
      key: "name",
      header: t("columnName"),
      render: (row) => (
        <div className="flex items-center gap-3">
          <Avatar className="size-8">
            <AvatarFallback className="bg-primary/10 text-xs text-primary">{initials(row.full_name)}</AvatarFallback>
          </Avatar>
          <span className="font-medium">{row.full_name}</span>
        </div>
      ),
    },
    { key: "phone", header: t("columnPhone"), render: (row) => row.phone || "—" },
    { key: "email", header: t("columnEmail"), render: (row) => row.email },
    { key: "status", header: t("columnStatus"), render: (row) => <StatusBadge status={row.status} /> },
    {
      key: "actions",
      header: "",
      className: "text-end",
      render: (row) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="size-8">
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setEditing(row)}>{tCommon("edit")}</DropdownMenuItem>
            {row.status !== "active" && (
              <DropdownMenuItem onClick={() => resendInvite(row)}>
                <Send className="size-4" /> {t("resendInvite")}
              </DropdownMenuItem>
            )}
            {row.status === "inactive" ? (
              <DropdownMenuItem onClick={() => setConfirmTarget({ row, action: "activate" })}>
                {tCommon("activate")}
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                variant="destructive"
                onClick={() => setConfirmTarget({ row, action: "deactivate" })}
              >
                {t("makeInactive")}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <DataTable
        data={data}
        columns={columns}
        getRowId={(row) => row.id}
        searchKeys={["full_name", "email", "phone"]}
        searchPlaceholder={t("searchPlaceholder")}
        filters={[
          {
            key: "status",
            label: tCommon("status"),
            options: [
              { value: "active", label: tStatuses("active") },
              { value: "invitation_sent", label: tStatuses("invitation_sent") },
              { value: "pending", label: tStatuses("pending") },
              { value: "inactive", label: tStatuses("inactive") },
              { value: "rejected", label: tStatuses("rejected") },
            ],
          },
        ]}
        emptyMessage={t("emptyMessage")}
        toolbarRight={
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="size-4" /> {t("addTitle")}
              </Button>
            </DialogTrigger>
            <AddPropertyHolderDialog onDone={() => setAddOpen(false)} />
          </Dialog>
        }
      />

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        {editing && <EditPropertyHolderDialog row={editing} onDone={() => setEditing(null)} />}
      </Dialog>

      <ConfirmDialog
        open={!!confirmTarget}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
        title={confirmTarget?.action === "activate" ? t("activateTitle") : t("deactivateTitle")}
        description={
          confirmTarget?.action === "activate"
            ? t("activateDescription", { name: confirmTarget?.row.full_name ?? "" })
            : t("deactivateDescription", { name: confirmTarget?.row.full_name ?? "" })
        }
        variant={confirmTarget?.action === "activate" ? "info" : "destructive"}
        confirmLabel={confirmTarget?.action === "activate" ? tCommon("activate") : t("makeInactive")}
        loading={confirmLoading}
        onConfirm={() => {
          if (confirmTarget) toggleStatus(confirmTarget.row, confirmTarget.action === "activate" ? "active" : "inactive");
        }}
      />
    </div>
  );
}

function AddPropertyHolderDialog({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const t = useTranslations("propertyHolders");
  const [loading, setLoading] = React.useState(false);
  const form = useForm<PropertyHolderCreateValues>({
    resolver: zodResolver(propertyHolderCreateSchema),
    defaultValues: { full_name: "", email: "", phone: "" },
  });

  async function onSubmit(values: PropertyHolderCreateValues) {
    setLoading(true);
    const res = await fetch("/api/property-holders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    setLoading(false);

    if (!res.ok) {
      const { error } = await res.json().catch(() => ({ error: t("genericError") }));
      toast.error(t("errorAddHolder"), { description: error });
      return;
    }
    toast.success(t("toastCreated"));
    form.reset();
    onDone();
    router.refresh();
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{t("addTitle")}</DialogTitle>
        <DialogDescription>{t("addDescription")}</DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="full_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fieldFullName")}</FormLabel>
                <FormControl>
                  <Input placeholder={t("namePlaceholder")} {...field} />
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
                  <Input type="email" placeholder={t("emailPlaceholder")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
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
          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="size-4 animate-spin" />}
              {t("saveAndInvite")}
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
}

function EditPropertyHolderDialog({ row, onDone }: { row: PropertyHolderRow; onDone: () => void }) {
  const router = useRouter();
  const t = useTranslations("propertyHolders");
  const [loading, setLoading] = React.useState(false);
  const form = useForm<PropertyHolderEditValues>({
    resolver: zodResolver(propertyHolderEditSchema),
    defaultValues: { full_name: row.full_name, phone: row.phone ?? "" },
  });

  async function onSubmit(values: PropertyHolderEditValues) {
    setLoading(true);
    const res = await fetch(`/api/property-holders/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    setLoading(false);

    if (!res.ok) {
      toast.error(t("errorSaveChanges"));
      return;
    }
    toast.success(t("toastUpdated"));
    onDone();
    router.refresh();
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{t("editTitle")}</DialogTitle>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="full_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fieldFullName")}</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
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
