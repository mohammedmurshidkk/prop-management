"use client";

import * as React from "react";
import { Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { SearchableSelect } from "@/components/searchable-select";
import { createClient } from "@/lib/supabase/client";
import type { AssignmentOption } from "@/lib/data/caretakers";

interface AssignmentRow {
  id: string;
  propertyId: string | null;
  unitId: string | null;
  label: string;
}

interface AssignmentWidgetProps {
  caretakerId: string;
  options: AssignmentOption[];
}

export function AssignmentWidget({ caretakerId, options }: AssignmentWidgetProps) {
  const t = useTranslations("caretakers");
  const tCommon = useTranslations("common");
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
        propertyId: r.property_id,
        unitId: r.unit_id,
        label: r.property_id
          ? t("wholeProperty", { name: r.properties?.name ?? t("propertyFallback") })
          : t("unitAssignmentLabel", {
              unit: r.units?.name ?? t("unitFallback"),
              property: r.units?.properties?.name ?? t("propertyFallback"),
            }),
      })),
    );
  }, [caretakerId, t]);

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
      toast.error(t("errorAddAssignment"), { description: error.message });
      return;
    }
    setSelected("");
    load();
  }

  async function handleRemove(assignmentId: string) {
    const supabase = createClient();
    const { error } = await supabase.from("caretaker_assignments").delete().eq("id", assignmentId);
    if (error) {
      toast.error(t("errorRemoveAssignment"));
      return;
    }
    load();
  }

  if (!assignments) {
    return <Loader2 className="size-4 animate-spin text-muted-foreground" />;
  }

  const usedPropertyIds = new Set(assignments.map((a) => a.propertyId).filter(Boolean));
  const usedUnitIds = new Set(assignments.map((a) => a.unitId).filter(Boolean));
  const availableOptions = options.filter(
    (o) => !(o.propertyId && usedPropertyIds.has(o.propertyId)) && !(o.unitId && usedUnitIds.has(o.unitId)),
  );

  return (
    <div className="space-y-3">
      {assignments.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("noAssignmentsYet")}</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {assignments.map((a) => (
            <li
              key={a.id}
              className="flex items-center gap-1.5 rounded-full border bg-muted/40 py-1 ps-3 pe-1.5 text-sm"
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
          placeholder={t("assignPlaceholder")}
          options={availableOptions.map((o) => ({
            value: o.id,
            label: o.propertyId
              ? t("wholeProperty", { name: o.propertyName ?? t("propertyFallback") })
              : t("unitAssignmentLabel", { unit: o.unitName ?? t("unitFallback"), property: o.propertyName ?? t("propertyFallback") }),
          }))}
          className="flex-1"
        />
        <Button type="button" variant="outline" disabled={!selected || adding} onClick={handleAdd}>
          {adding ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          {tCommon("add")}
        </Button>
      </div>
    </div>
  );
}
