"use client";

import * as React from "react";
import { FileText, Image as ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

type MediaTable = "property_photos" | "property_docs" | "unit_photos" | "unit_docs";

export interface MediaFile {
  id: string;
  storage_path: string;
  label?: string | null;
}

interface MediaUploaderProps {
  table: MediaTable;
  parentIdField: "property_id" | "unit_id";
  parentId: string;
  initialFiles: MediaFile[];
  withLabel?: boolean;
  accept?: string;
  emptyText: string;
}

export function MediaUploader({
  table,
  parentIdField,
  parentId,
  initialFiles,
  withLabel = false,
  accept,
  emptyText,
}: MediaUploaderProps) {
  const t = useTranslations("media");
  const [files, setFiles] = React.useState(initialFiles);
  const [uploading, setUploading] = React.useState(false);
  const [pendingLabel, setPendingLabel] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);

  async function handleUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    if (withLabel && !pendingLabel.trim()) {
      toast.error(t("addLabelFirst"));
      return;
    }

    setUploading(true);
    const supabase = createClient();

    for (const file of Array.from(fileList)) {
      const storagePath = `${table}/${parentId}/${Date.now()}-${file.name}`;
      const { error: uploadError } = await supabase.storage.from("property-media").upload(storagePath, file);

      if (uploadError) {
        toast.error(t("uploadErrorFile", { file: file.name }), { description: uploadError.message });
        continue;
      }

      const { data, error: insertError } = await supabase
        .from(table)
        .insert({
          [parentIdField]: parentId,
          storage_path: storagePath,
          ...(withLabel ? { label: pendingLabel.trim() } : {}),
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any)
        .select()
        .single();

      if (insertError || !data) {
        toast.error(t("saveErrorFile", { file: file.name }));
        continue;
      }

      setFiles((prev) => [...prev, data as MediaFile]);
    }

    setPendingLabel("");
    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function handleDelete(file: MediaFile) {
    const supabase = createClient();
    await supabase.storage.from("property-media").remove([file.storage_path]);
    const { error } = await supabase.from(table).delete().eq("id", file.id);
    if (error) {
      toast.error(t("removeError"));
      return;
    }
    setFiles((prev) => prev.filter((f) => f.id !== file.id));
  }

  return (
    <div className="space-y-3">
      {files.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      ) : (
        <ul className="space-y-2">
          {files.map((file) => (
            <li
              key={file.id}
              className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2 text-sm"
            >
              <div className="flex min-w-0 items-center gap-2">
                {accept?.includes("image") ? (
                  <ImageIcon className="size-4 shrink-0 text-muted-foreground" />
                ) : (
                  <FileText className="size-4 shrink-0 text-muted-foreground" />
                )}
                <span className="truncate">{file.label || file.storage_path.split("/").pop()}</span>
              </div>
              <Button variant="ghost" size="icon" className="size-7 shrink-0" onClick={() => handleDelete(file)}>
                <Trash2 className="size-4 text-destructive" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        {withLabel && (
          <Input
            placeholder={t("labelPlaceholder")}
            value={pendingLabel}
            onChange={(e) => setPendingLabel(e.target.value)}
            className="sm:max-w-[220px]"
          />
        )}
        <Button
          type="button"
          variant="outline"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="w-full sm:w-auto"
        >
          {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
          {t("upload")}
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={accept}
          className="hidden"
          onChange={(e) => handleUpload(e.target.files)}
        />
      </div>
    </div>
  );
}
