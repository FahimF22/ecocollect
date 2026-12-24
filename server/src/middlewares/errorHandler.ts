import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';
import { isProduction } from '../config/env.js';

interface ErrorBody {
  success: false;
  message: string;
  errors?: unknown;
  stack?: string;
}

/** Map Zod issues to `{ field, message }` pairs the frontend can show next to inputs. */
const formatZodIssues = (error: ZodError) =>
  error.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let statusCode = 500;
  const body: ErrorBody = { success: false, message: 'Something went wrong. Please try again.' };

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    body.message = err.message;
    if (err.details !== undefined) body.errors = err.details;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    body.message = 'Validation failed';
    body.errors = formatZodIssues(err);
  } else if (err instanceof SyntaxError && 'body' in err) {
    // Malformed JSON request body
    statusCode = 400;
    body.message = 'Request body is not valid JSON';
  } else if (typeof err?.status === 'number' && err.status < 500) {
    // Errors raised by body-parser and other Express middleware (e.g. payload too large)
    statusCode = err.status;
    body.message = err.message;
  }

  if (statusCode >= 500) {
    console.error(err);
    if (!isProduction && err instanceof Error) {
      body.message = err.message;
      body.stack = err.stack;
    }
  }

  res.status(statusCode).json(body);
};
