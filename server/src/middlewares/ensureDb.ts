import type { RequestHandler } from 'express';
import { connectDB } from '../config/db.js';

/** Make sure MongoDB is connected before a route touches it (needed on serverless cold starts). */
export const ensureDb: RequestHandler = async (_req, _res, next) => {
  await connectDB();
  next();
};
