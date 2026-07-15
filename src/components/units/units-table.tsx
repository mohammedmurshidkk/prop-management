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
import { UnitForm } from "@/components/units/unit-form";
import { EditUnitDialog } from "@/components/units/edit-unit-dialog";
import { formatAED } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { UnitRow } from "@/lib/data/units";

interface UnitsTableProps {
  data: UnitRow[];
  properties: { id: string; name: string }[];
}

export function UnitsTable({ data, properties }: UnitsTableProps) {
  const router = useRouter();
  const t = useTranslations("units");
  const tCommon = useTranslations("common");
  const tStatuses = useTranslations("statuses");
  const [addOpen, setAddOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<UnitRow | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<UnitRow | null>(null);
  const [confirmLoading, setConfirmLoading] = React.useState(false);

  async function handleDelete() {
    if (!deleteTarget) return;
    setConfirmLoading(true);
    const supabase = createClient();
    const { error } = await supabase.from("units").delete().eq("id", deleteTarget.id);
    setConfirmLoading(false);
    setDeleteTarget(null);

    if (error) {
      toast.error(t("errorDeleteUnit"), { description: error.message });
      return;
    }
    toast.success(t("toastDeleted"));
    router.refresh();
  }

  const columns: DataTableColumn<UnitRow>[] = [
    {
      key: "name",
      header: t("columnUnit"),
      render: (row) => (
        <div>
          <div className="font-medium">{row.name}</div>
          <div className="text-xs text-muted-foreground">{row.propertyName}</div>
        </div>
      ),
    },
    { key: "floor", header: t("columnFloor"), render: (row) => row.floor ?? "—" },
    { key: "size_sqft", header: t("columnSize"), render: (row) => (row.size_sqft ? t("sizeSqft", { size: row.size_sqft }) : "—") },
    { key: "rent_monthly", header: t("columnRent"), render: (row) => formatAED(row.rent_monthly) },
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
            <DropdownMenuItem variant="destructive" onClick={() => setDeleteTarget(row)}>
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
        searchKeys={["name", "propertyName", "unit_no"]}
        searchPlaceholder={t("searchPlaceholder")}
        filters={[
          {
            key: "property_id",
            label: t("fieldProperty"),
            options: properties.map((p) => ({ value: p.id, label: p.name })),
          },
          {
            key: "status",
            label: tCommon("status"),
            options: [
              { value: "vacant", label: tStatuses("vacant") },
              { value: "occupied", label: tStatuses("occupied") },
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
              <UnitForm properties={properties} onDone={() => setAddOpen(false)} />
            </DialogContent>
          </Dialog>
        }
      />

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        {editing && <EditUnitDialog unit={editing} properties={properties} onDone={() => setEditing(null)} />}
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={t("deleteTitle")}
        description={t("deleteDescription", { name: deleteTarget?.name ?? "" })}
        variant="destructive"
        confirmLabel={tCommon("delete")}
        loading={confirmLoading}
        onConfirm={handleDelete}
      />
    </div>
  );
}
