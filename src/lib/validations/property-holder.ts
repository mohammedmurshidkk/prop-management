import { z } from "zod";

export const propertyHolderCreateSchema = z.object({
  full_name: z.string().min(1, "Name is required"),
  email: z.string().min(1, "Email is required").email("Enter a valid email address"),
  phone: z.string().optional(),
});
export type PropertyHolderCreateValues = z.infer<typeof propertyHolderCreateSchema>;

export const propertyHolderEditSchema = z.object({
  full_name: z.string().min(1, "Name is required"),
  phone: z.string().optional(),
});
export type PropertyHolderEditValues = z.infer<typeof propertyHolderEditSchema>;
