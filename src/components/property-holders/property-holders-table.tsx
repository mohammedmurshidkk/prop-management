"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2, MoreHorizontal, Plus, Send } from "lucide-react";
import { toast } from "sonner";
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
      toast.error("Couldn't update status");
      return;
    }
    toast.success(nextStatus === "active" ? "Property holder activated" : "Property holder marked inactive");
    router.refresh();
  }

  async function resendInvite(row: PropertyHolderRow) {
    const res = await fetch(`/api/property-holders/${row.id}/resend`, { method: "POST" });
    if (!res.ok) {
      toast.error("Couldn't resend invite");
      return;
    }
    toast.success(`Invite resent to ${row.email}`);
    router.refresh();
  }

  const columns: DataTableColumn<PropertyHolderRow>[] = [
    {
      key: "name",
      header: "Name",
      render: (row) => (
        <div className="flex items-center gap-3">
          <Avatar className="size-8">
            <AvatarFallback className="bg-primary/10 text-xs text-primary">{initials(row.full_name)}</AvatarFallback>
          </Avatar>
          <span className="font-medium">{row.full_name}</span>
        </div>
      ),
    },
    { key: "phone", header: "Phone", render: (row) => row.phone || "—" },
    { key: "email", header: "Email", render: (row) => row.email },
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
            {row.status !== "active" && (
              <DropdownMenuItem onClick={() => resendInvite(row)}>
                <Send className="size-4" /> Resend invite
              </DropdownMenuItem>
            )}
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
        searchKeys={["full_name", "email", "phone"]}
        searchPlaceholder="Search property holders…"
        filters={[
          {
            key: "status",
            label: "Status",
            options: [
              { value: "active", label: "Active" },
              { value: "invitation_sent", label: "Invitation sent" },
              { value: "pending", label: "Pending" },
              { value: "inactive", label: "Inactive" },
              { value: "rejected", label: "Rejected" },
            ],
          },
        ]}
        emptyMessage="No property holders yet. Add one to get started."
        toolbarRight={
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="size-4" /> Add Property Holder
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
        title={confirmTarget?.action === "activate" ? "Activate property holder?" : "Make property holder inactive?"}
        description={
          confirmTarget?.action === "activate"
            ? `${confirmTarget?.row.full_name} will regain access to their properties.`
            : `${confirmTarget?.row.full_name} will lose access immediately. Their properties remain untouched.`
        }
        variant={confirmTarget?.action === "activate" ? "info" : "destructive"}
        confirmLabel={confirmTarget?.action === "activate" ? "Activate" : "Make inactive"}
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
      const { error } = await res.json().catch(() => ({ error: "Something went wrong" }));
      toast.error("Couldn't add property holder", { description: error });
      return;
    }
    toast.success(`Invite sent to ${values.email}`);
    form.reset();
    onDone();
    router.refresh();
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Add Property Holder</DialogTitle>
        <DialogDescription>
          They&apos;ll receive an email invite to set their password and sign in.
        </DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="full_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Rashid Property Holdings" {...field} />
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
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="owner@company.ae" {...field} />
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
                <FormLabel>Phone</FormLabel>
                <FormControl>
                  <Input placeholder="+971 5X XXX XXXX" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="size-4 animate-spin" />}
              Save & Invite
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
}

function EditPropertyHolderDialog({ row, onDone }: { row: PropertyHolderRow; onDone: () => void }) {
  const router = useRouter();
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
      toast.error("Couldn't save changes");
      return;
    }
    toast.success("Property holder updated");
    onDone();
    router.refresh();
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Edit Property Holder</DialogTitle>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="full_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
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
                <FormLabel>Phone</FormLabel>
                <FormControl>
                  <Input placeholder="+971 5X XXX XXXX" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="size-4 animate-spin" />}
              Save changes
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
}
