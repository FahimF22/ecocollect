import { z } from "zod";

/** Bangladeshi mobile number, with or without the +88 country code. */
export const BD_PHONE_REGEX = /^(?:\+?88)?01[3-9]\d{8}$/;

/** Store phone numbers in one format: 01XXXXXXXXX. */
export const normalizePhone = (value: string) => value.replace(/[\s-]/g, "").replace(/^\+?88/, "");

export const nameSchema = z
  .string({ error: "Full name is required" })
  .trim()
  .min(2, "Name must be at least 2 characters")
  .max(60, "Name must be at most 60 characters")
  .regex(
    /^[\p{L}\p{M} .'-]+$/u,
    "Name can only contain letters, spaces, dots, apostrophes and hyphens",
  );

export const emailSchema = z
  .string({ error: "Email is required" })
  .trim()
  .min(1, "Email is required")
  .max(120, "Email is too long")
  .pipe(z.email("Enter a valid email address"));

export const phoneSchema = z
  .string({ error: "Phone number is required" })
  .trim()
  .min(1, "Phone number is required")
  .transform(normalizePhone)
  .pipe(
    z.string().regex(BD_PHONE_REGEX, "Enter a valid Bangladeshi mobile number, e.g. 01712345678"),
  );

export const passwordSchema = z
  .string({ error: "Password is required" })
  .min(8, "Password must be at least 8 characters")
  .max(64, "Password must be at most 64 characters")
  .regex(/[A-Za-z]/, "Password must contain at least one letter")
  .regex(/\d/, "Password must contain at least one number");

export const registerSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    phone: phoneSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export type RegisterInput = z.input<typeof registerSchema>;
export type LoginInput = z.input<typeof loginSchema>;
