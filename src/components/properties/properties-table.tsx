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
import { PropertyForm } from "@/components/properties/property-form";
import { EditPropertyDialog } from "@/components/properties/edit-property-dialog";
import { EMIRATE_LABELS } from "@/lib/format";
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
      toast.error("That didn't work", { description: error.message });
      return;
    }
    toast.success(
      action === "delete" ? "Property deleted" : action === "activate" ? "Property activated" : "Property marked inactive",
    );
    router.refresh();
  }

  const columns: DataTableColumn<PropertyRow>[] = [
    {
      key: "name",
      header: "Name",
      render: (row) => (
        <div>
          <div className="font-medium">{row.name}</div>
          <div className="text-xs text-muted-foreground">{EMIRATE_LABELS[row.emirate]}</div>
        </div>
      ),
    },
    { key: "address", header: "Address", render: (row) => <span className="text-muted-foreground">{row.address}</span> },
    { key: "caretaker", header: "Caretaker", render: (row) => row.caretakerName ?? "—" },
    {
      key: "units",
      header: "Units",
      render: (row) => (
        <span>
          {row.totalUnits} total <span className="text-muted-foreground">· {row.occupiedUnits} occ / {row.vacantUnits} vac</span>
        </span>
      ),
    },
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
            {row.status === "inactive" ? (
              <DropdownMenuItem onClick={() => setConfirmTarget({ row, action: "activate" })}>
                Activate
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={() => setConfirmTarget({ row, action: "deactivate" })}>
                Make inactive
              </DropdownMenuItem>
            )}
            <DropdownMenuItem variant="destructive" onClick={() => setConfirmTarget({ row, action: "delete" })}>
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
        searchKeys={["name", "address"]}
        searchPlaceholder="Search properties…"
        filters={[
          {
            key: "status",
            label: "Status",
            options: [
              { value: "active", label: "Active" },
              { value: "inactive", label: "Inactive" },
            ],
          },
        ]}
        emptyMessage="No properties yet. Add your first property to get started."
        toolbarRight={
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="size-4" /> Add Property
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Property</DialogTitle>
                <DialogDescription>You can attach photos and documents after saving.</DialogDescription>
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
            ? "Delete this property?"
            : confirmTarget?.action === "activate"
              ? "Activate this property?"
              : "Make this property inactive?"
        }
        description={
          confirmTarget?.action === "delete"
            ? `${confirmTarget?.row.name} and all its units will be permanently deleted. This can't be undone.`
            : confirmTarget?.action === "activate"
              ? `${confirmTarget?.row.name} will become visible across the portfolio again.`
              : `${confirmTarget?.row.name} will be hidden from active listings. Units and tenants are untouched.`
        }
        variant={confirmTarget?.action === "delete" ? "destructive" : confirmTarget?.action === "activate" ? "info" : "warning"}
        confirmLabel={confirmTarget?.action === "delete" ? "Delete" : confirmTarget?.action === "activate" ? "Activate" : "Make inactive"}
        loading={confirmLoading}
        onConfirm={handleConfirm}
      />
    </div>
  );
}
