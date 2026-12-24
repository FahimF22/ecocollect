import { z } from "zod";

/** Same limits as the API (which also checks the file's real signature). */
export const IMAGE_RULES = {
  maxBytes: 4 * 1024 * 1024,
  types: ["image/jpeg", "image/png", "image/webp"] as readonly string[],
  accept: "image/jpeg,image/png,image/webp",
};

/** Optional image file chosen in a form. */
export const imageFileSchema = z
  .custom<File | null>((value) => value === null || value instanceof File, "Choose an image file")
  .refine(
    (file) => !file || IMAGE_RULES.types.includes(file.type),
    "Only JPG, PNG or WebP images are allowed",
  )
  .refine((file) => !file || file.size <= IMAGE_RULES.maxBytes, "Image must be 4 MB or smaller");
