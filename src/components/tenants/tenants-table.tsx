"use client";

import * as React from "react";
import { useRouter } from "@/i18n/navigation";
import { MoreHorizontal, Plus } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { TenantForm } from "@/components/tenants/tenant-form";
import { AgreementsPanel, type VacantUnitOption } from "@/components/tenants/agreements-panel";
import { initials } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { TenantRow } from "@/lib/data/tenants";
import type { Profile } from "@/lib/types/database";

interface TenantsTableProps {
  data: TenantRow[];
  currentUserId: string;
  isSuperAdmin: boolean;
  propertyHolders: Profile[];
  vacantUnits: VacantUnitOption[];
}

export function TenantsTable({ data, currentUserId, isSuperAdmin, propertyHolders, vacantUnits }: TenantsTableProps) {
  const router = useRouter();
  const t = useTranslations("tenants");
  const tCommon = useTranslations("common");
  const tStatuses = useTranslations("statuses");
  const [addOpen, setAddOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<TenantRow | null>(null);
  const [confirmTarget, setConfirmTarget] = React.useState<
    { row: TenantRow; action: "activate" | "deactivate" } | null
  >(null);
  const [confirmLoading, setConfirmLoading] = React.useState(false);

  async function toggleStatus(row: TenantRow, nextStatus: "active" | "inactive") {
    setConfirmLoading(true);
    const supabase = createClient();
    const { error } = await supabase.from("tenants").update({ status: nextStatus } as never).eq("id", row.id);
    setConfirmLoading(false);
    setConfirmTarget(null);

    if (error) {
      toast.error(t("errorUpdateStatus"), { description: error.message });
      return;
    }
    toast.success(nextStatus === "active" ? t("toastActivated") : t("toastDeactivated"));
    router.refresh();
  }

  const columns: DataTableColumn<TenantRow>[] = [
    {
      key: "name",
      header: t("columnName"),
      render: (row) => (
        <div className="flex items-center gap-3">
          <Avatar className="size-8">
            <AvatarFallback className="bg-primary/10 text-xs text-primary">{initials(row.name)}</AvatarFallback>
          </Avatar>
          <div>
            <div className="font-medium">{row.name}</div>
            {row.organization_name && <div className="text-xs text-muted-foreground">{row.organization_name}</div>}
          </div>
        </div>
      ),
    },
    { key: "phone", header: t("columnPhone"), render: (row) => row.phone || "—" },
    { key: "email", header: t("columnEmail"), render: (row) => row.email || "—" },
    {
      key: "agreements",
      header: t("columnAgreements"),
      render: (row) => (row.activeAgreementCount > 0 ? t("agreementsActive", { count: row.activeAgreementCount }) : "—"),
    },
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
            {row.status === "inactive" ? (
              <DropdownMenuItem onClick={() => setConfirmTarget({ row, action: "activate" })}>
                {tCommon("activate")}
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                variant="destructive"
                onClick={() => setConfirmTarget({ row, action: "deactivate" })}
              >
                {tCommon("deactivate")}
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
        searchKeys={["name", "email", "phone", "organization_name"]}
        searchPlaceholder={t("searchPlaceholder")}
        filters={[
          {
            key: "status",
            label: tCommon("status"),
            options: [
              { value: "active", label: tStatuses("active") },
              { value: "inactive", label: tStatuses("inactive") },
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
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("addTitle")}</DialogTitle>
              </DialogHeader>
              <TenantForm
                currentUserId={currentUserId}
                isSuperAdmin={isSuperAdmin}
                propertyHolders={propertyHolders}
                onDone={() => setAddOpen(false)}
              />
            </DialogContent>
          </Dialog>
        }
      />

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        {editing && (
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{editing.name}</DialogTitle>
            </DialogHeader>
            <Tabs defaultValue="details">
              <TabsList>
                <TabsTrigger value="details">{t("tabDetails")}</TabsTrigger>
                <TabsTrigger value="agreements">{t("tabAgreements")}</TabsTrigger>
              </TabsList>
              <TabsContent value="details" className="mt-4">
                <TenantForm
                  currentUserId={currentUserId}
                  isSuperAdmin={isSuperAdmin}
                  propertyHolders={propertyHolders}
                  tenant={editing}
                  onDone={() => setEditing(null)}
                />
              </TabsContent>
              <TabsContent value="agreements" className="mt-4">
                <AgreementsPanel tenantId={editing.id} vacantUnits={vacantUnits} />
              </TabsContent>
            </Tabs>
          </DialogContent>
        )}
      </Dialog>

      <ConfirmDialog
        open={!!confirmTarget}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
        title={confirmTarget?.action === "activate" ? t("activateTitle") : t("deactivateTitle")}
        description={
          confirmTarget?.action === "activate"
            ? t("activateDescription", { name: confirmTarget?.row.name ?? "" })
            : t("deactivateDescription", { name: confirmTarget?.row.name ?? "" })
        }
        variant={confirmTarget?.action === "activate" ? "info" : "warning"}
        confirmLabel={confirmTarget?.action === "activate" ? tCommon("activate") : tCommon("deactivate")}
        loading={confirmLoading}
        onConfirm={() => {
          if (confirmTarget) toggleStatus(confirmTarget.row, confirmTarget.action === "activate" ? "active" : "inactive");
        }}
      />
    </div>
  );
}
