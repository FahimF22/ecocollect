import { z } from "zod";
import { emailSchema, nameSchema, passwordSchema, phoneSchema } from "@/lib/validations/auth";

export { NO_AREA } from "@/components/forms/area-select";

export const operatorDetailsSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  area: z.string(),
});

export const createOperatorSchema = operatorDetailsSchema.extend({ password: passwordSchema });

export type OperatorDetailsInput = z.input<typeof operatorDetailsSchema>;
export type CreateOperatorInput = z.input<typeof createOperatorSchema>;
