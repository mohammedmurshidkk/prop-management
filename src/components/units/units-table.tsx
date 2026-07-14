"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Plus } from "lucide-react";
import { toast } from "sonner";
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
      toast.error("Couldn't delete unit", { description: error.message });
      return;
    }
    toast.success("Unit deleted");
    router.refresh();
  }

  const columns: DataTableColumn<UnitRow>[] = [
    {
      key: "name",
      header: "Unit",
      render: (row) => (
        <div>
          <div className="font-medium">{row.name}</div>
          <div className="text-xs text-muted-foreground">{row.propertyName}</div>
        </div>
      ),
    },
    { key: "floor", header: "Floor", render: (row) => row.floor ?? "—" },
    { key: "size_sqft", header: "Size", render: (row) => (row.size_sqft ? `${row.size_sqft} sqft` : "—") },
    { key: "rent_monthly", header: "Rent", render: (row) => formatAED(row.rent_monthly) },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (row) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="size-8">
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setEditing(row)}>Edit</DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={() => setDeleteTarget(row)}>
              Delete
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
        searchPlaceholder="Search units…"
        filters={[
          {
            key: "property_id",
            label: "Property",
            options: properties.map((p) => ({ value: p.id, label: p.name })),
          },
          {
            key: "status",
            label: "Status",
            options: [
              { value: "vacant", label: "Vacant" },
              { value: "occupied", label: "Occupied" },
              { value: "inactive", label: "Inactive" },
            ],
          },
        ]}
        emptyMessage="No units yet. Add your first unit to get started."
        toolbarRight={
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="size-4" /> Add Unit
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Unit</DialogTitle>
                <DialogDescription>You can attach photos and documents after saving.</DialogDescription>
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
        title="Delete this unit?"
        description={`${deleteTarget?.name} will be permanently deleted. This can't be undone.`}
        variant="destructive"
        confirmLabel="Delete"
        loading={confirmLoading}
        onConfirm={handleDelete}
      />
    </div>
  );
}
