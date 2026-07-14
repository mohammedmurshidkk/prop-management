import { z } from "zod";

export const tenantSchema = z.object({
  name: z.string().min(1, "Name is required"),
  organization_name: z.string().optional(),
  phone: z.string().min(1, "Phone is required"),
  email: z.string().email("Enter a valid email address").optional().or(z.literal("")),
  purpose: z.string().optional(),
  id_doc_type: z.enum(["emirates_id", "passport", "trade_license"]).optional(),
  id_doc_number: z.string().optional(),
  admin_id: z.string().optional(),
  status: z.enum(["active", "inactive"]).optional(),
});
export type TenantValues = z.infer<typeof tenantSchema>;

export const AGREEMENT_STATUSES = ["draft", "active", "expired", "terminated"] as const;

export const agreementSchema = z.object({
  unit_id: z.string().min(1, "Select a unit"),
  start_date: z.string().min(1, "Start date is required"),
  end_date: z.string().min(1, "End date is required"),
  rent_amount: z.string().regex(/^\d+(\.\d+)?$/, "Enter a valid amount"),
  deposit: z.string().regex(/^\d+(\.\d+)?$/, "Enter a valid amount"),
  status: z.enum(AGREEMENT_STATUSES),
  notes: z.string().optional(),
});
export type AgreementValues = z.infer<typeof agreementSchema>;
