import { z } from "zod";

const experienceEntrySchema = z.object({
  position: z.string().min(1, "Required"),
  workplace: z.string().min(1, "Required"),
  from_year: z.string().regex(/^\d{4}$/, "4-digit year"),
  to_year: z.string().regex(/^\d{4}$/, "4-digit year"),
});

export const caretakerCreateSchema = z.object({
  full_name: z.string().min(1, "Name is required"),
  email: z.string().min(1, "Email is required").email("Enter a valid email address"),
  phone: z.string().optional(),
  date_of_birth: z.string().optional(),
  id_doc_type: z.enum(["emirates_id", "passport", "trade_license"]).optional(),
  id_doc_number: z.string().optional(),
  previous_experience: z.array(experienceEntrySchema),
});
export type CaretakerCreateValues = z.infer<typeof caretakerCreateSchema>;

export const caretakerEditSchema = caretakerCreateSchema.omit({ email: true });
export type CaretakerEditValues = z.infer<typeof caretakerEditSchema>;
