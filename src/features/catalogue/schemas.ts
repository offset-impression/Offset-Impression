import { z } from "zod";

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Please enter a web address name.")
  .max(80, "Keep it under 80 characters.")
  .regex(
    /^[a-z0-9]+(-[a-z0-9]+)*$/,
    "Use lowercase letters, numbers and single dashes, e.g. folding-cartons.",
  );
const sortOrder = z.coerce
  .number({ message: "Enter a whole number." })
  .int("Enter a whole number.")
  .min(0, "Use 0 or more.")
  .max(9999, "Use a number under 10,000.");
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max.toLocaleString("en")} characters.`);

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Please enter a name.")
    .max(120, "Keep the name under 120 characters."),
  slug,
  description: optionalText(4000),
  sortOrder,
});

export const productSchema = z.object({
  categoryId: z.uuid("Please choose a service."),
  name: z
    .string()
    .trim()
    .min(1, "Please enter a name.")
    .max(160, "Keep the name under 160 characters."),
  slug,
  summary: optionalText(500),
  description: optionalText(20000),
  sortOrder,
});

/** "Folding Cartons (Pharma)" → "folding-cartons-pharma" */
export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGES = 8;
