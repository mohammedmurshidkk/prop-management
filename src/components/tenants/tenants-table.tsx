"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Plus } from "lucide-react";
import { toast } from "sonner";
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
      toast.error("Couldn't update status", { description: error.message });
      return;
    }
    toast.success(nextStatus === "active" ? "Tenant activated" : "Tenant marked inactive");
    router.refresh();
  }

  const columns: DataTableColumn<TenantRow>[] = [
    {
      key: "name",
      header: "Name",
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
    { key: "phone", header: "Phone", render: (row) => row.phone || "—" },
    { key: "email", header: "Email", render: (row) => row.email || "—" },
    {
      key: "agreements",
      header: "Agreements",
      render: (row) => (row.activeAgreementCount > 0 ? `${row.activeAgreementCount} active` : "—"),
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
              <DropdownMenuItem
                variant="destructive"
                onClick={() => setConfirmTarget({ row, action: "deactivate" })}
              >
                Make inactive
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
        searchPlaceholder="Search tenants…"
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
        emptyMessage="No tenants yet. Add one to get started."
        toolbarRight={
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="size-4" /> Add Tenant
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Tenant</DialogTitle>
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
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger value="agreements">Agreements</TabsTrigger>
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
        title={confirmTarget?.action === "activate" ? "Activate tenant?" : "Make tenant inactive?"}
        description={
          confirmTarget?.action === "activate"
            ? `${confirmTarget?.row.name} will be marked active again.`
            : `${confirmTarget?.row.name} will be marked inactive. Existing agreements are untouched.`
        }
        variant={confirmTarget?.action === "activate" ? "info" : "warning"}
        confirmLabel={confirmTarget?.action === "activate" ? "Activate" : "Make inactive"}
        loading={confirmLoading}
        onConfirm={() => {
          if (confirmTarget) toggleStatus(confirmTarget.row, confirmTarget.action === "activate" ? "active" : "inactive");
        }}
      />
    </div>
  );
}
