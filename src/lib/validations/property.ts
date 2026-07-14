import { z } from "zod";

export const EMIRATES = [
  "dubai",
  "abu_dhabi",
  "sharjah",
  "ajman",
  "umm_al_quwain",
  "ras_al_khaimah",
  "fujairah",
] as const;

export const propertySchema = z.object({
  name: z.string().min(1, "Property name is required"),
  address: z.string().min(1, "Address is required"),
  emirate: z.enum(EMIRATES, { message: "Select an emirate" }),
  description: z.string().optional(),
  amenities: z.string().optional(),
  admin_id: z.string().optional(),
});
export type PropertyValues = z.infer<typeof propertySchema>;
