import type { Response } from 'express';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface SuccessPayload<T> {
  statusCode?: number;
  message?: string;
  data?: T;
  meta?: PaginationMeta;
}

/** Every successful response has the shape `{ success: true, message, data, meta? }`. */
export function sendResponse<T>(
  res: Response,
  { statusCode = 200, message = 'OK', data, meta }: SuccessPayload<T>,
) {
  res.status(statusCode).json({ success: true, message, data, ...(meta && { meta }) });
}

export const paginationMeta = (total: number, page: number, limit: number): PaginationMeta => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});

export const skipFor = (page: number, limit: number) => (page - 1) * limit;

/** Escape user input before using it inside a RegExp search. */
export const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
