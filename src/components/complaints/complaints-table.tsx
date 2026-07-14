"use client";

import * as React from "react";
import { Plus } from "lucide-react";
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
  const [addOpen, setAddOpen] = React.useState(false);
  const [viewing, setViewing] = React.useState<ComplaintRow | null>(null);

  const columns: DataTableColumn<ComplaintRow>[] = [
    {
      key: "description",
      header: "Complaint",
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
    { key: "tenant", header: "Tenant", render: (row) => row.tenantName ?? "—" },
    { key: "caretaker", header: "Caretaker", render: (row) => row.caretakerName ?? "Unassigned" },
    { key: "reported_on", header: "Reported", render: (row) => formatDate(row.reported_on) },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <div className="space-y-4">
      <DataTable
        data={data}
        columns={columns}
        getRowId={(row) => row.id}
        searchKeys={["description", "propertyName", "unitName", "tenantName"]}
        searchPlaceholder="Search complaints…"
        filters={[
          {
            key: "status",
            label: "Status",
            options: [
              { value: "open", label: "Open" },
              { value: "in_progress", label: "In Progress" },
              { value: "resolved", label: "Resolved" },
              { value: "closed", label: "Closed" },
            ],
          },
        ]}
        emptyMessage="No complaints logged yet."
        onRowClick={(row) => setViewing(row)}
        toolbarRight={
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="size-4" /> Log Complaint
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Log Complaint</DialogTitle>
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
