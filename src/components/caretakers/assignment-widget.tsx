"use client";

import * as React from "react";
import { Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SearchableSelect } from "@/components/searchable-select";
import { createClient } from "@/lib/supabase/client";
import type { AssignmentOption } from "@/lib/data/caretakers";

interface AssignmentRow {
  id: string;
  label: string;
}

interface AssignmentWidgetProps {
  caretakerId: string;
  options: AssignmentOption[];
}

export function AssignmentWidget({ caretakerId, options }: AssignmentWidgetProps) {
  const [assignments, setAssignments] = React.useState<AssignmentRow[] | null>(null);
  const [selected, setSelected] = React.useState("");
  const [adding, setAdding] = React.useState(false);

  const load = React.useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("caretaker_assignments")
      .select("id, property_id, unit_id, properties(name), units(name, properties(name))")
      .eq("caretaker_id", caretakerId)
      .eq("active", true);

    const rows = (data ?? []) as unknown as {
      id: string;
      property_id: string | null;
      unit_id: string | null;
      properties: { name: string } | null;
      units: { name: string; properties: { name: string } | null } | null;
    }[];

    setAssignments(
      rows.map((r) => ({
        id: r.id,
        label: r.property_id
          ? `${r.properties?.name ?? "Property"} (whole property)`
          : `${r.units?.name ?? "Unit"} — ${r.units?.properties?.name ?? "Unit"}`,
      })),
    );
  }, [caretakerId]);

  React.useEffect(() => {
    load();
  }, [load]);

  async function handleAdd() {
    if (!selected) return;
    const option = options.find((o) => o.id === selected);
    if (!option) return;

    setAdding(true);
    const supabase = createClient();
    const { error } = await supabase.from("caretaker_assignments").insert({
      caretaker_id: caretakerId,
      property_id: option.propertyId,
      unit_id: option.unitId,
      active: true,
    } as never);
    setAdding(false);

    if (error) {
      toast.error("Couldn't add assignment", { description: error.message });
      return;
    }
    setSelected("");
    load();
  }

  async function handleRemove(assignmentId: string) {
    const supabase = createClient();
    const { error } = await supabase.from("caretaker_assignments").delete().eq("id", assignmentId);
    if (error) {
      toast.error("Couldn't remove assignment");
      return;
    }
    load();
  }

  if (!assignments) {
    return <Loader2 className="size-4 animate-spin text-muted-foreground" />;
  }

  const usedOptionLabels = new Set(assignments.map((a) => a.label));
  const availableOptions = options.filter((o) => !usedOptionLabels.has(o.label));

  return (
    <div className="space-y-3">
      {assignments.length === 0 ? (
        <p className="text-sm text-muted-foreground">No properties or units assigned yet.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {assignments.map((a) => (
            <li
              key={a.id}
              className="flex items-center gap-1.5 rounded-full border bg-muted/40 py-1 pl-3 pr-1.5 text-sm"
            >
              {a.label}
              <button
                type="button"
                onClick={() => handleRemove(a.id)}
                className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center gap-2">
        <SearchableSelect
          value={selected}
          onChange={setSelected}
          placeholder="Assign a property or unit…"
          options={availableOptions.map((o) => ({ value: o.id, label: o.label }))}
          className="flex-1"
        />
        <Button type="button" variant="outline" disabled={!selected || adding} onClick={handleAdd}>
          {adding ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          Add
        </Button>
      </div>
    </div>
  );
}
