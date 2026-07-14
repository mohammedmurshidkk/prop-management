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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { CaretakerFields } from "@/components/caretakers/caretaker-fields";
import { AssignmentWidget } from "@/components/caretakers/assignment-widget";
import { initials } from "@/lib/format";
import {
  caretakerCreateSchema,
  caretakerEditSchema,
  type CaretakerCreateValues,
  type CaretakerEditValues,
} from "@/lib/validations/caretaker";
import type { CaretakerRow, AssignmentOption } from "@/lib/data/caretakers";

export function CaretakersTable({ data, assignmentOptions }: { data: CaretakerRow[]; assignmentOptions: AssignmentOption[] }) {
  const router = useRouter();
  const [addOpen, setAddOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<CaretakerRow | null>(null);
  const [confirmTarget, setConfirmTarget] = React.useState<
    { row: CaretakerRow; action: "activate" | "deactivate" } | null
  >(null);
  const [confirmLoading, setConfirmLoading] = React.useState(false);

  async function toggleStatus(row: CaretakerRow, nextStatus: "active" | "inactive") {
    setConfirmLoading(true);
    const res = await fetch(`/api/caretakers/${row.id}`, {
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
    toast.success(nextStatus === "active" ? "Caretaker activated" : "Caretaker marked inactive");
    router.refresh();
  }

  async function resendInvite(row: CaretakerRow) {
    const res = await fetch(`/api/caretakers/${row.id}/resend`, { method: "POST" });
    if (!res.ok) {
      toast.error("Couldn't resend invite");
      return;
    }
    toast.success(`Invite resent to ${row.email}`);
    router.refresh();
  }

  const columns: DataTableColumn<CaretakerRow>[] = [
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
    {
      key: "assignments",
      header: "Assignments",
      render: (row) => (row.activeAssignmentCount > 0 ? `${row.activeAssignmentCount} active` : "—"),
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

  const deactivateHasAssignments = confirmTarget?.action === "deactivate" && confirmTarget.row.activeAssignmentCount > 0;

  return (
    <div className="space-y-4">
      <DataTable
        data={data}
        columns={columns}
        getRowId={(row) => row.id}
        searchKeys={["full_name", "email", "phone"]}
        searchPlaceholder="Search caretakers…"
        filters={[
          {
            key: "status",
            label: "Status",
            options: [
              { value: "active", label: "Active" },
              { value: "invitation_sent", label: "Invitation sent" },
              { value: "pending", label: "Pending" },
              { value: "inactive", label: "Inactive" },
            ],
          },
        ]}
        emptyMessage="No caretakers yet. Add one to get started."
        toolbarRight={
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="size-4" /> Add Caretaker
              </Button>
            </DialogTrigger>
            <AddCaretakerDialog onDone={() => setAddOpen(false)} />
          </Dialog>
        }
      />

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        {editing && (
          <EditCaretakerDialog row={editing} assignmentOptions={assignmentOptions} onDone={() => setEditing(null)} />
        )}
      </Dialog>

      <ConfirmDialog
        open={!!confirmTarget}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
        title={confirmTarget?.action === "activate" ? "Activate caretaker?" : "Make caretaker inactive?"}
        description={
          confirmTarget?.action === "activate"
            ? `${confirmTarget?.row.full_name} will regain access.`
            : deactivateHasAssignments
              ? `${confirmTarget?.row.full_name} has ${confirmTarget?.row.activeAssignmentCount} active assignment(s). They'll lose access immediately — reassign those properties/units to another caretaker first if needed.`
              : `${confirmTarget?.row.full_name} will lose access immediately.`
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

function AddCaretakerDialog({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const form = useForm<CaretakerCreateValues>({
    resolver: zodResolver(caretakerCreateSchema),
    defaultValues: {
      full_name: "",
      email: "",
      phone: "",
      date_of_birth: "",
      id_doc_type: undefined,
      id_doc_number: "",
      previous_experience: [],
    },
  });

  async function onSubmit(values: CaretakerCreateValues) {
    setLoading(true);
    const payload = {
      ...values,
      previous_experience: values.previous_experience.map((e) => ({
        ...e,
        from_year: Number(e.from_year),
        to_year: Number(e.to_year),
      })),
    };
    const res = await fetch("/api/caretakers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setLoading(false);

    if (!res.ok) {
      const { error } = await res.json().catch(() => ({ error: "Something went wrong" }));
      toast.error("Couldn't add caretaker", { description: error });
      return;
    }
    toast.success(`Invite sent to ${values.email}`);
    form.reset();
    onDone();
    router.refresh();
  }

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Add Caretaker</DialogTitle>
        <DialogDescription>They&apos;ll receive an email invite to set their password and sign in.</DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
          <FormField
            control={form.control}
            name="full_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Faisal Ahmed" {...field} />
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
                  <Input type="email" placeholder="caretaker@demo.ae" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <CaretakerFields control={form.control} />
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

function EditCaretakerDialog({
  row,
  assignmentOptions,
  onDone,
}: {
  row: CaretakerRow;
  assignmentOptions: AssignmentOption[];
  onDone: () => void;
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const form = useForm<CaretakerEditValues>({
    resolver: zodResolver(caretakerEditSchema),
    defaultValues: {
      full_name: row.full_name,
      phone: row.phone ?? "",
      date_of_birth: row.details?.date_of_birth ?? "",
      id_doc_type: row.details?.id_doc_type ?? undefined,
      id_doc_number: row.details?.id_doc_number ?? "",
      previous_experience: (row.details?.previous_experience ?? []).map((e) => ({
        ...e,
        from_year: String(e.from_year),
        to_year: String(e.to_year),
      })),
    },
  });

  async function onSubmit(values: CaretakerEditValues) {
    setLoading(true);
    const payload = {
      ...values,
      previous_experience: values.previous_experience.map((e) => ({
        ...e,
        from_year: Number(e.from_year),
        to_year: Number(e.to_year),
      })),
    };
    const res = await fetch(`/api/caretakers/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setLoading(false);

    if (!res.ok) {
      toast.error("Couldn't save changes");
      return;
    }
    toast.success("Caretaker updated");
    onDone();
    router.refresh();
  }

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{row.full_name}</DialogTitle>
      </DialogHeader>
      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="assignments">Assignments</TabsTrigger>
        </TabsList>
        <TabsContent value="details" className="mt-4">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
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
              <CaretakerFields control={form.control} />
              <DialogFooter>
                <Button type="submit" disabled={loading}>
                  {loading && <Loader2 className="size-4 animate-spin" />}
                  Save changes
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </TabsContent>
        <TabsContent value="assignments" className="mt-4">
          <AssignmentWidget caretakerId={row.id} options={assignmentOptions} />
        </TabsContent>
      </Tabs>
    </DialogContent>
  );
}
