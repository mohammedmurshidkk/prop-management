"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UnitForm } from "@/components/units/unit-form";
import { MediaUploader, type MediaFile } from "@/components/media/media-uploader";
import { createClient } from "@/lib/supabase/client";
import type { UnitRow } from "@/lib/data/units";

interface EditUnitDialogProps {
  unit: UnitRow;
  properties: { id: string; name: string }[];
  onDone: () => void;
}

export function EditUnitDialog({ unit, properties, onDone }: EditUnitDialogProps) {
  const t = useTranslations("units");
  const [photos, setPhotos] = React.useState<MediaFile[] | null>(null);
  const [docs, setDocs] = React.useState<MediaFile[] | null>(null);

  React.useEffect(() => {
    const supabase = createClient();
    supabase
      .from("unit_photos")
      .select("id, storage_path")
      .eq("unit_id", unit.id)
      .then(({ data }) => setPhotos(data ?? []));
    supabase
      .from("unit_docs")
      .select("id, storage_path, label")
      .eq("unit_id", unit.id)
      .then(({ data }) => setDocs(data ?? []));
  }, [unit.id]);

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{unit.name}</DialogTitle>
      </DialogHeader>
      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">{t("tabDetails")}</TabsTrigger>
          <TabsTrigger value="photos">{t("tabPhotos")}</TabsTrigger>
          <TabsTrigger value="docs">{t("tabDocs")}</TabsTrigger>
        </TabsList>
        <TabsContent value="details" className="mt-4">
          <UnitForm properties={properties} unit={unit} onDone={onDone} />
        </TabsContent>
        <TabsContent value="photos" className="mt-4">
          {photos && (
            <MediaUploader
              table="unit_photos"
              parentIdField="unit_id"
              parentId={unit.id}
              initialFiles={photos}
              accept="image/*"
              emptyText={t("noPhotosYet")}
            />
          )}
        </TabsContent>
        <TabsContent value="docs" className="mt-4">
          {docs && (
            <MediaUploader
              table="unit_docs"
              parentIdField="unit_id"
              parentId={unit.id}
              initialFiles={docs}
              withLabel
              accept=".pdf,.jpg,.jpeg,.png"
              emptyText={t("noDocsYet")}
            />
          )}
        </TabsContent>
      </Tabs>
    </DialogContent>
  );
}
