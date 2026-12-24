import type { ErrorRequestHandler } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';
import { isProduction } from '../config/env.js';
import { isStripeError } from '../config/stripe.js';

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

const toLabel = (field: string) =>
  field.charAt(0).toUpperCase() +
  field
    .slice(1)
    .replace(/([A-Z])/g, ' $1')
    .toLowerCase();

/** MongoDB duplicate key error (E11000), e.g. an email or category name that already exists. */
const isDuplicateKeyError = (err: unknown): err is { code: number; keyValue?: object } =>
  typeof err === 'object' && err !== null && 'code' in err && err.code === 11000;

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
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    body.message = 'Validation failed';
    body.errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err instanceof mongoose.Error.VersionError) {
    statusCode = 409;
    body.message = 'This record was changed by someone else just now. Refresh and try again.';
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    body.message = `Invalid ${err.path}`;
  } else if (isDuplicateKeyError(err)) {
    statusCode = 409;
    const field = Object.keys(err.keyValue ?? {})[0];
    body.message = field ? `${toLabel(field)} already exists` : 'This record already exists';
  } else if (err instanceof mongoose.Error.MongooseServerSelectionError) {
    statusCode = 503;
    body.message = 'Database is temporarily unavailable. Please try again shortly.';
  } else if (err instanceof SyntaxError && 'body' in err) {
    // Malformed JSON request body
    statusCode = 400;
    body.message = 'Request body is not valid JSON';
  } else if (isStripeError(err)) {
    // Stripe was unreachable or refused a call we did not expect to fail.
    console.error('Stripe error:', err.type, err.code, err.message);
    statusCode = 502;
    body.message = 'The payment gateway could not be reached. Please try again in a moment.';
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
