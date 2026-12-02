import { z } from "zod";

export const CATEGORY_TYPES = ["INCOME", "EXPENSE"] as const;

export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Category name is required.")
    .max(40, "Category name must be at most 40 characters."),
  type: z.enum(CATEGORY_TYPES, {
    message: "Please select a category type.",
  }),
  icon: z
    .string()
    .trim()
    .min(1, "Icon or emoji is required.")
    .max(8, "Icon must be at most 8 characters."),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Please enter a valid hex color (e.g. #10b981)."),
});

export type CategoryFormInput = z.infer<typeof categoryFormSchema>;
