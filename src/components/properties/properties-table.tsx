"use client";

import * as React from "react";
import { useRouter } from "@/i18n/navigation";
import { MoreHorizontal, Plus } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { PropertyForm } from "@/components/properties/property-form";
import { EditPropertyDialog } from "@/components/properties/edit-property-dialog";
import { createClient } from "@/lib/supabase/client";
import type { PropertyRow } from "@/lib/data/properties";
import type { Profile } from "@/lib/types/database";

interface PropertiesTableProps {
  data: PropertyRow[];
  currentUserId: string;
  isSuperAdmin: boolean;
  propertyHolders: Profile[];
}

export function PropertiesTable({ data, currentUserId, isSuperAdmin, propertyHolders }: PropertiesTableProps) {
  const router = useRouter();
  const t = useTranslations("properties");
  const tCommon = useTranslations("common");
  const tStatuses = useTranslations("statuses");
  const tEmirates = useTranslations("emirates");
  const [addOpen, setAddOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<PropertyRow | null>(null);
  const [confirmTarget, setConfirmTarget] = React.useState<
    { row: PropertyRow; action: "activate" | "deactivate" | "delete" } | null
  >(null);
  const [confirmLoading, setConfirmLoading] = React.useState(false);

  async function handleConfirm() {
    if (!confirmTarget) return;
    setConfirmLoading(true);
    const supabase = createClient();
    const { row, action } = confirmTarget;

    const { error } =
      action === "delete"
        ? await supabase.from("properties").delete().eq("id", row.id)
        : await supabase
            .from("properties")
            .update({ status: action === "activate" ? "active" : "inactive" } as never)
            .eq("id", row.id);

    setConfirmLoading(false);
    setConfirmTarget(null);

    if (error) {
      toast.error(t("errorGeneric"), { description: error.message });
      return;
    }
    toast.success(
      action === "delete" ? t("toastDeleted") : action === "activate" ? t("toastActivated") : t("toastDeactivated"),
    );
    router.refresh();
  }

  const columns: DataTableColumn<PropertyRow>[] = [
    {
      key: "name",
      header: t("columnName"),
      render: (row) => (
        <div>
          <div className="font-medium">{row.name}</div>
          <div className="text-xs text-muted-foreground">{tEmirates(row.emirate)}</div>
        </div>
      ),
    },
    { key: "address", header: t("columnAddress"), render: (row) => <span className="text-muted-foreground">{row.address}</span> },
    { key: "caretaker", header: t("columnCaretaker"), render: (row) => row.caretakerName ?? "—" },
    {
      key: "units",
      header: t("columnUnits"),
      render: (row) => (
        <span>
          {t("unitsTotal", { count: row.totalUnits })}{" "}
          <span className="text-muted-foreground">· {t("unitsOccVac", { occ: row.occupiedUnits, vac: row.vacantUnits })}</span>
        </span>
      ),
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
              <DropdownMenuItem onClick={() => setConfirmTarget({ row, action: "deactivate" })}>
                {tCommon("deactivate")}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem variant="destructive" onClick={() => setConfirmTarget({ row, action: "delete" })}>
              {tCommon("delete")}
            </DropdownMenuItem>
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
        searchKeys={["name", "address"]}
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
                <DialogDescription>{t("addDescription")}</DialogDescription>
              </DialogHeader>
              <PropertyForm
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
          <EditPropertyDialog
            property={editing}
            isSuperAdmin={isSuperAdmin}
            propertyHolders={propertyHolders}
            onDone={() => setEditing(null)}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={!!confirmTarget}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
        title={
          confirmTarget?.action === "delete"
            ? t("deleteTitle")
            : confirmTarget?.action === "activate"
              ? t("activateTitle")
              : t("deactivateTitle")
        }
        description={
          confirmTarget?.action === "delete"
            ? t("deleteDescription", { name: confirmTarget?.row.name ?? "" })
            : confirmTarget?.action === "activate"
              ? t("activateDescription", { name: confirmTarget?.row.name ?? "" })
              : t("deactivateDescription", { name: confirmTarget?.row.name ?? "" })
        }
        variant={confirmTarget?.action === "delete" ? "destructive" : confirmTarget?.action === "activate" ? "info" : "warning"}
        confirmLabel={
          confirmTarget?.action === "delete"
            ? tCommon("delete")
            : confirmTarget?.action === "activate"
              ? tCommon("activate")
              : tCommon("deactivate")
        }
        loading={confirmLoading}
        onConfirm={handleConfirm}
      />
    </div>
  );
}
