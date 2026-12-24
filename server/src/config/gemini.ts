import { ApiError as GeminiApiError, GoogleGenAI } from '@google/genai';
import { env } from './env.js';
import { ApiError } from '../utils/ApiError.js';

let client: GoogleGenAI | null = null;

/** The Gemini client, created on first use so the API boots without an AI key. */
export function getGemini() {
  if (!env.GEMINI_API_KEY) {
    throw new ApiError(503, 'The assistant is not available right now. Please try again later.');
  }
  client ??= new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  return client;
}

export const isGeminiError = (error: unknown): error is GeminiApiError =>
  error instanceof GeminiApiError;
