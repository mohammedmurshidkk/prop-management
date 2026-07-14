import { z } from "zod";

export const COMPLAINT_STATUSES = ["open", "in_progress", "resolved", "closed"] as const;

export const complaintCreateSchema = z.object({
  property_id: z.string().min(1, "Select a property"),
  unit_id: z.string().optional(),
  tenant_id: z.string().optional(),
  description: z.string().min(1, "Description is required"),
});
export type ComplaintCreateValues = z.infer<typeof complaintCreateSchema>;

export const complaintUpdateSchema = z.object({
  status: z.enum(COMPLAINT_STATUSES),
  caretaker_id: z.string().optional(),
  notes: z.string().optional(),
});
export type ComplaintUpdateValues = z.infer<typeof complaintUpdateSchema>;
