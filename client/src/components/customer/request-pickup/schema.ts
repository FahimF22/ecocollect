import { z } from "zod";
import { REQUEST_RULES, TIME_SLOTS } from "@/lib/config";
import { dhakaDateFromToday } from "@/lib/dates";
import { phoneSchema } from "@/lib/validations/auth";
import { imageFileSchema } from "@/lib/validations/image";

const { minItemWeightKg, maxItemWeightKg, maxNoteLength } = REQUEST_RULES;

/** Kept as text while typing; converted to a number on submit. */
const weightField = z
  .string()
  .trim()
  .min(1, "Enter the estimated weight")
  .refine((value) => Number.isFinite(Number(value)), "Enter a number, e.g. 2.5")
  .refine((value) => Number(value) >= minItemWeightKg, `At least ${minItemWeightKg} kg`)
  .refine((value) => Number(value) <= maxItemWeightKg, `At most ${maxItemWeightKg} kg`);

const note = (label: string) =>
  z.string().trim().max(maxNoteLength, `${label} must be at most ${maxNoteLength} characters`);

export const pickupItemSchema = z.object({
  category: z.string(),
  estimatedWeight: weightField,
  description: note("Description"),
  image: imageFileSchema,
});

const inPickupWindow = (value: string) =>
  value >= dhakaDateFromToday(REQUEST_RULES.minDaysAhead) &&
  value <= dhakaDateFromToday(REQUEST_RULES.maxDaysAhead);

export const requestPickupSchema = z.object({
  items: z
    .array(pickupItemSchema)
    .min(1, "Choose at least one category")
    .max(REQUEST_RULES.maxCategories, `Choose at most ${REQUEST_RULES.maxCategories} categories`),
  area: z.string().min(1, "Choose your service area"),
  address: z
    .string()
    .trim()
    .min(5, "Pickup address must be at least 5 characters")
    .max(250, "Pickup address must be at most 250 characters"),
  preferredDate: z
    .string()
    .min(1, "Choose a pickup date")
    .refine(inPickupWindow, "Choose a date from tomorrow up to 30 days ahead"),
  timeSlot: z
    .string()
    .refine((value) => (TIME_SLOTS as readonly string[]).includes(value), "Choose a time slot"),
  contactPhone: phoneSchema,
  instructions: note("Instructions"),
});

export type RequestPickupInput = z.input<typeof requestPickupSchema>;
export type RequestPickupOutput = z.output<typeof requestPickupSchema>;
export type PickupItemInput = RequestPickupInput["items"][number];

/** Fields checked before leaving the pickup step. */
export const PICKUP_FIELDS = [
  "area",
  "address",
  "preferredDate",
  "timeSlot",
  "contactPhone",
  "instructions",
] as const satisfies readonly (keyof RequestPickupInput)[];

export const totalWeight = (items: readonly { estimatedWeight: string }[]) =>
  items.reduce((sum, item) => sum + (Number(item.estimatedWeight) || 0), 0);
