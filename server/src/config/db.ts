import mongoose from 'mongoose';
import { env } from './env.js';

mongoose.set('strictQuery', true);

/**
 * One shared connection promise. Serverless platforms (Vercel) reuse the same
 * module between invocations, so caching the promise avoids opening a new
 * connection for every request.
 */
let connecting: Promise<typeof mongoose> | null = null;

export function connectDB(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose);

  connecting ??= mongoose
    .connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10_000 })
    .catch((error: unknown) => {
      connecting = null; // allow the next request to retry
      throw error;
    });

  return connecting;
}

export async function disconnectDB(): Promise<void> {
  connecting = null;
  await mongoose.disconnect();
}

const READY_STATES: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export const getDbStatus = () => READY_STATES[mongoose.connection.readyState] ?? 'unknown';
