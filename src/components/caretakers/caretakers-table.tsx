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
  const t = useTranslations("caretakers");
  const tCommon = useTranslations("common");
  const tStatuses = useTranslations("statuses");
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
      toast.error(t("errorUpdateStatus"));
      return;
    }
    toast.success(nextStatus === "active" ? t("toastActivated") : t("toastDeactivated"));
    router.refresh();
  }

  async function resendInvite(row: CaretakerRow) {
    const res = await fetch(`/api/caretakers/${row.id}/resend`, { method: "POST" });
    if (!res.ok) {
      toast.error(t("errorResendInvite"));
      return;
    }
    toast.success(t("toastInviteResent"));
    router.refresh();
  }

  const columns: DataTableColumn<CaretakerRow>[] = [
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
    {
      key: "assignments",
      header: t("columnAssignments"),
      render: (row) => (row.activeAssignmentCount > 0 ? t("assignmentsActive", { count: row.activeAssignmentCount }) : "—"),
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
                {tCommon("deactivate")}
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
        title={confirmTarget?.action === "activate" ? t("activateTitle") : t("deactivateTitle")}
        description={
          confirmTarget?.action === "activate"
            ? t("activateDescription", { name: confirmTarget?.row.full_name ?? "" })
            : deactivateHasAssignments
              ? t("deactivateDescriptionWithAssignments", {
                  name: confirmTarget?.row.full_name ?? "",
                  count: confirmTarget?.row.activeAssignmentCount ?? 0,
                })
              : t("deactivateDescriptionSimple", { name: confirmTarget?.row.full_name ?? "" })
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

function AddCaretakerDialog({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const t = useTranslations("caretakers");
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
      const { error } = await res.json().catch(() => ({ error: t("genericError") }));
      toast.error(t("errorAddCaretaker"), { description: error });
      return;
    }
    toast.success(t("toastCreated"));
    form.reset();
    onDone();
    router.refresh();
  }

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{t("addTitle")}</DialogTitle>
        <DialogDescription>{t("addDescription")}</DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="max-h-[70vh] space-y-4 overflow-y-auto pe-1">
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
          <CaretakerFields control={form.control} />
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
  const t = useTranslations("caretakers");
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
      toast.error(t("errorSaveChanges"));
      return;
    }
    toast.success(t("toastUpdated"));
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
          <TabsTrigger value="details">{t("tabDetails")}</TabsTrigger>
          <TabsTrigger value="assignments">{t("tabAssignments")}</TabsTrigger>
        </TabsList>
        <TabsContent value="details" className="mt-4">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="max-h-[60vh] space-y-4 overflow-y-auto pe-1">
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
              <CaretakerFields control={form.control} />
              <DialogFooter>
                <Button type="submit" disabled={loading}>
                  {loading && <Loader2 className="size-4 animate-spin" />}
                  {t("saveChanges")}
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
