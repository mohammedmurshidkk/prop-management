"use client";

import * as React from "react";
import { DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PropertyForm } from "@/components/properties/property-form";
import { MediaUploader, type MediaFile } from "@/components/media/media-uploader";
import { createClient } from "@/lib/supabase/client";
import type { PropertyRow } from "@/lib/data/properties";
import type { Profile } from "@/lib/types/database";

interface EditPropertyDialogProps {
  property: PropertyRow;
  isSuperAdmin: boolean;
  propertyHolders: Profile[];
  onDone: () => void;
}

export function EditPropertyDialog({ property, isSuperAdmin, propertyHolders, onDone }: EditPropertyDialogProps) {
  const [photos, setPhotos] = React.useState<MediaFile[] | null>(null);
  const [docs, setDocs] = React.useState<MediaFile[] | null>(null);

  React.useEffect(() => {
    const supabase = createClient();
    supabase
      .from("property_photos")
      .select("id, storage_path")
      .eq("property_id", property.id)
      .then(({ data }) => setPhotos(data ?? []));
    supabase
      .from("property_docs")
      .select("id, storage_path, label")
      .eq("property_id", property.id)
      .then(({ data }) => setDocs(data ?? []));
  }, [property.id]);

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{property.name}</DialogTitle>
      </DialogHeader>
      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="photos">Photos</TabsTrigger>
          <TabsTrigger value="docs">Documents</TabsTrigger>
        </TabsList>
        <TabsContent value="details" className="mt-4">
          <PropertyForm
            currentUserId={property.admin_id}
            isSuperAdmin={isSuperAdmin}
            propertyHolders={propertyHolders}
            property={property}
            onDone={onDone}
          />
        </TabsContent>
        <TabsContent value="photos" className="mt-4">
          {photos && (
            <MediaUploader
              table="property_photos"
              parentIdField="property_id"
              parentId={property.id}
              initialFiles={photos}
              accept="image/*"
              emptyText="No photos uploaded yet."
            />
          )}
        </TabsContent>
        <TabsContent value="docs" className="mt-4">
          {docs && (
            <MediaUploader
              table="property_docs"
              parentIdField="property_id"
              parentId={property.id}
              initialFiles={docs}
              withLabel
              accept=".pdf,.jpg,.jpeg,.png"
              emptyText="No documents uploaded yet (e.g. NOC, Tax Certificate)."
            />
          )}
        </TabsContent>
      </Tabs>
    </DialogContent>
  );
}
