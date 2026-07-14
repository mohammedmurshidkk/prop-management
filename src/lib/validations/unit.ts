import { z } from "zod";

export const FURNISHING_OPTIONS = [
  "Fully Furnished",
  "Semi Furnished",
  "AC",
  "Kitchen Appliances",
  "Built-in Wardrobe",
  "Sofa Set",
  "Dining Table",
  "Washing Machine",
] as const;

export const UNIT_STATUSES = ["vacant", "occupied", "inactive"] as const;

export const unitSchema = z.object({
  property_id: z.string().min(1, "Select a property"),
  name: z.string().min(1, "Unit name is required"),
  unit_no: z.string().optional(),
  floor: z.string().optional(),
  size_sqft: z
    .string()
    .regex(/^\d*\.?\d*$/, "Must be a positive number")
    .optional()
    .or(z.literal("")),
  rent_monthly: z.string().regex(/^\d+(\.\d+)?$/, "Enter a valid amount"),
  deposit_amount: z.string().regex(/^\d+(\.\d+)?$/, "Enter a valid amount"),
  furnishings: z.array(z.string()),
  status: z.enum(UNIT_STATUSES),
});
export type UnitValues = z.infer<typeof unitSchema>;
