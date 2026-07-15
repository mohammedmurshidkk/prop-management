"use client";

import { useFieldArray, type ArrayPath, type Control, type FieldValues, type Path } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { SearchableSelect } from "@/components/searchable-select";
import { ID_DOC_LABELS } from "@/lib/format";

interface CaretakerFieldsProps<T extends FieldValues> {
  control: Control<T>;
}

export function CaretakerFields<T extends FieldValues>({ control }: CaretakerFieldsProps<T>) {
  const t = useTranslations("caretakers");
  const tCommon = useTranslations("common");
  const tIdDocTypes = useTranslations("idDocTypes");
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
            <FormLabel>{t("fieldPhone")}</FormLabel>
            <FormControl>
              <Input placeholder={t("phonePlaceholder")} {...field} />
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
              <FormLabel>{t("fieldDob")}</FormLabel>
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
              <FormLabel>{t("fieldIdDoc")}</FormLabel>
              <SearchableSelect
                value={field.value}
                onChange={field.onChange}
                placeholder={t("selectIdDocType")}
                options={Object.keys(ID_DOC_LABELS).map((value) => ({ value, label: tIdDocTypes(value) }))}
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
            <FormLabel>{t("fieldIdDocNumber")}</FormLabel>
            <FormControl>
              <Input placeholder={tCommon("optional")} {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <FormLabel>{t("fieldExperience")}</FormLabel>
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
            <Plus className="size-3.5" /> {t("addExperience")}
          </Button>
        </div>
        {fields.length === 0 && <p className="text-sm text-muted-foreground">{t("noneAdded")}</p>}
        {fields.map((field, index) => (
          <div key={field.id} className="grid grid-cols-[1fr_1fr_auto_auto_auto] items-end gap-2 rounded-lg border p-2">
            <FormField
              control={control}
              name={`previous_experience.${index}.position` as Path<T>}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">{t("fieldPosition")}</FormLabel>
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
                  <FormLabel className="text-xs">{t("fieldWorkplace")}</FormLabel>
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
                  <FormLabel className="text-xs">{t("fieldFromShort")}</FormLabel>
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
                  <FormLabel className="text-xs">{t("fieldToShort")}</FormLabel>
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
