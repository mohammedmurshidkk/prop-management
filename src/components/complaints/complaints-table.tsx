"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { ComplaintForm } from "@/components/complaints/complaint-form";
import { ComplaintDetailDialog } from "@/components/complaints/complaint-detail-dialog";
import { formatDate } from "@/lib/format";
import type { ComplaintRow } from "@/lib/data/complaints";

interface ComplaintsTableProps {
  data: ComplaintRow[];
  properties: { id: string; name: string }[];
  units: { id: string; name: string; property_id: string }[];
  tenants: { id: string; name: string }[];
  caretakers: { id: string; full_name: string }[];
}

export function ComplaintsTable({ data, properties, units, tenants, caretakers }: ComplaintsTableProps) {
  const t = useTranslations("complaints");
  const tCommon = useTranslations("common");
  const tStatuses = useTranslations("statuses");
  const [addOpen, setAddOpen] = React.useState(false);
  const [viewing, setViewing] = React.useState<ComplaintRow | null>(null);

  const columns: DataTableColumn<ComplaintRow>[] = [
    {
      key: "description",
      header: t("columnComplaint"),
      render: (row) => (
        <div>
          <div className="line-clamp-1 font-medium">{row.description}</div>
          <div className="text-xs text-muted-foreground">
            {row.propertyName}
            {row.unitName ? ` — ${row.unitName}` : ""}
          </div>
        </div>
      ),
    },
    { key: "tenant", header: t("columnTenant"), render: (row) => row.tenantName ?? "—" },
    { key: "caretaker", header: t("columnCaretaker"), render: (row) => row.caretakerName ?? t("unassigned") },
    { key: "reported_on", header: t("columnReported"), render: (row) => formatDate(row.reported_on) },
    { key: "status", header: t("columnStatus"), render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <div className="space-y-4">
      <DataTable
        data={data}
        columns={columns}
        getRowId={(row) => row.id}
        searchKeys={["description", "propertyName", "unitName", "tenantName"]}
        searchPlaceholder={t("searchPlaceholder")}
        filters={[
          {
            key: "status",
            label: tCommon("status"),
            options: [
              { value: "open", label: tStatuses("open") },
              { value: "in_progress", label: tStatuses("in_progress") },
              { value: "resolved", label: tStatuses("resolved") },
              { value: "closed", label: tStatuses("closed") },
            ],
          },
        ]}
        emptyMessage={t("emptyMessage")}
        onRowClick={(row) => setViewing(row)}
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
              <ComplaintForm properties={properties} units={units} tenants={tenants} onDone={() => setAddOpen(false)} />
            </DialogContent>
          </Dialog>
        }
      />

      <Dialog open={!!viewing} onOpenChange={(open) => !open && setViewing(null)}>
        {viewing && (
          <ComplaintDetailDialog complaint={viewing} caretakers={caretakers} onDone={() => setViewing(null)} />
        )}
      </Dialog>
    </div>
  );
}
