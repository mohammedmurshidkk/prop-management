"use client";

import { useFieldArray, type ArrayPath, type Control, type FieldValues, type Path } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { SearchableSelect } from "@/components/searchable-select";
import { ID_DOC_LABELS } from "@/lib/format";

interface CaretakerFieldsProps<T extends FieldValues> {
  control: Control<T>;
}

export function CaretakerFields<T extends FieldValues>({ control }: CaretakerFieldsProps<T>) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: "previous_experience" as ArrayPath<T>,
  });

  return (
    <>
      <FormField
        control={control}
        name={"phone" as Path<T>}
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
      <div className="grid grid-cols-2 gap-4">
        <FormField
          control={control}
          name={"date_of_birth" as Path<T>}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Date of Birth</FormLabel>
              <FormControl>
                <Input type="date" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name={"id_doc_type" as Path<T>}
          render={({ field }) => (
            <FormItem>
              <FormLabel>ID Document</FormLabel>
              <SearchableSelect
                value={field.value}
                onChange={field.onChange}
                placeholder="Select type…"
                options={Object.entries(ID_DOC_LABELS).map(([value, label]) => ({ value, label }))}
              />
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <FormField
        control={control}
        name={"id_doc_number" as Path<T>}
        render={({ field }) => (
          <FormItem>
            <FormLabel>ID Document Number</FormLabel>
            <FormControl>
              <Input placeholder="Optional" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <FormLabel>Previous Experience</FormLabel>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              append({
                position: "",
                workplace: "",
                from_year: String(new Date().getFullYear()),
                to_year: String(new Date().getFullYear()),
              } as never)
            }
          >
            <Plus className="size-3.5" /> Add
          </Button>
        </div>
        {fields.length === 0 && <p className="text-sm text-muted-foreground">None added.</p>}
        {fields.map((field, index) => (
          <div key={field.id} className="grid grid-cols-[1fr_1fr_auto_auto_auto] items-end gap-2 rounded-lg border p-2">
            <FormField
              control={control}
              name={`previous_experience.${index}.position` as Path<T>}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Position</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={control}
              name={`previous_experience.${index}.workplace` as Path<T>}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Workplace</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={control}
              name={`previous_experience.${index}.from_year` as Path<T>}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">From</FormLabel>
                  <FormControl>
                    <Input type="number" className="w-20" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={control}
              name={`previous_experience.${index}.to_year` as Path<T>}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">To</FormLabel>
                  <FormControl>
                    <Input type="number" className="w-20" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </div>
        ))}
      </div>
    </>
  );
}
