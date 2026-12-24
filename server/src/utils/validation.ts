import { isValidObjectId } from 'mongoose';
import { z } from 'zod';

/** A 24-character MongoDB ObjectId string. */
export const objectId = z
  .string()
  .trim()
  .refine((value) => isValidObjectId(value) && /^[a-f\d]{24}$/i.test(value), 'Invalid id');

export const idParams = z.object({ id: objectId });

/** Optional trimmed text: empty strings become `undefined`. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be at most ${max} characters`)
    .optional()
    .transform((value) => (value ? value : undefined));

/** Bangladeshi mobile number, e.g. 01712345678 or +8801712345678. */
export const bdPhone = z
  .string()
  .trim()
  .regex(/^(?:\+?88)?01[3-9]\d{8}$/, 'Enter a valid Bangladeshi mobile number (e.g. 01712345678)');

/** Query-string boolean: accepts true/false/1/0. */
export const queryBoolean = z
  .enum(['true', 'false', '1', '0'])
  .transform((value) => value === 'true' || value === '1');

/** Shared list query: page, limit, search and sort order. */
export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export type PaginationQuery = z.infer<typeof paginationQuery>;

/** Boolean from a JSON body (true/false) or a multipart form field ("true"/"false"). */
export const formBoolean = z.union([
  z.boolean(),
  z.enum(['true', 'false']).transform((value) => value === 'true'),
]);

/**
 * A list of short strings. Accepts a JSON array, a JSON-encoded form field or
 * newline/comma separated text; trims items, drops blanks and duplicates.
 */
export const textList = (maxItems: number, maxLength: number) =>
  z.preprocess(
    (value) => {
      let list = value;
      if (typeof value === 'string') {
        const text = value.trim();
        if (text.startsWith('[')) {
          try {
            list = JSON.parse(text);
          } catch {
            return value;
          }
        } else {
          list = text.split(/[\n,]/);
        }
      }
      if (!Array.isArray(list)) return list;
      const cleaned = list.map((item) => (typeof item === 'string' ? item.trim() : item));
      return [...new Set(cleaned.filter((item) => item !== ''))];
    },
    z
      .array(z.string().max(maxLength, `Each item must be at most ${maxLength} characters`))
      .max(maxItems, `Add at most ${maxItems} items`),
  );

/** Status filter used by admin lists of things that can be activated/deactivated. */
export const activeStatusFilter = z.enum(['all', 'active', 'inactive']).default('all');

export const activeFilter = (status: 'all' | 'active' | 'inactive') =>
  status === 'all' ? {} : { isActive: status === 'active' };

export const statusBody = z.object({
  isActive: z.boolean({ error: 'isActive must be true or false' }),
});

// ---------------------------------------------------------------------------
// Account fields: the same rules as the registration form in the Next.js app.
// ---------------------------------------------------------------------------

export const personName = z
  .string({ error: 'Full name is required' })
  .trim()
  .min(2, 'Name must be at least 2 characters')
  .max(60, 'Name must be at most 60 characters')
  .regex(
    /^[\p{L}\p{M} .'-]+$/u,
    'Name can only contain letters, spaces, dots, apostrophes and hyphens',
  );

export const emailAddress = z
  .string({ error: 'Email is required' })
  .trim()
  .toLowerCase()
  .max(120, 'Email is too long')
  .pipe(z.email('Enter a valid email address'));

/** Stored in one format: 01XXXXXXXXX. */
export const mobilePhone = z
  .string({ error: 'Phone number is required' })
  .trim()
  .transform((value) => value.replace(/[\s-]/g, '').replace(/^\+?88/, ''))
  .pipe(
    z.string().regex(/^01[3-9]\d{8}$/, 'Enter a valid Bangladeshi mobile number, e.g. 01712345678'),
  );

export const password = z
  .string({ error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .max(64, 'Password must be at most 64 characters')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter')
  .regex(/\d/, 'Password must contain at least one number');
