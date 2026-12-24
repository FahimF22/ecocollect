import { FinishReason, type Content } from '@google/genai';
import { env } from '../../config/env.js';
import { getGemini, isGeminiError } from '../../config/gemini.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildSystemInstruction, type AssistantUser } from './ai.prompt.js';
import { AI_LIMITS, type ChatMessage } from './ai.validation.js';

const TIMEOUT_MS = 25_000;

/** What the model sees: the latest messages, starting with one of the user's. */
function toContents(messages: ChatMessage[]): Content[] {
  const recent = messages.slice(-AI_LIMITS.contextMessages);
  while (recent.length > 1 && recent[0].role !== 'user') recent.shift();
  return recent.map((message) => ({
    role: message.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: message.content }],
  }));
}

/** Turn a Gemini failure into a message the chat can show. */
function toApiError(error: unknown) {
  if (isGeminiError(error)) {
    console.error(`Gemini error ${error.status}:`, error.message);
    if (error.status === 429) {
      return new ApiError(
        429,
        'The assistant is answering a lot of questions right now. Please wait a minute and try again.',
      );
    }
    if (error.status === 400 && /token|too long|context/i.test(error.message)) {
      return new ApiError(400, 'This conversation is too long. Start a new chat to continue.');
    }
    return new ApiError(503, 'The assistant is not available right now. Please try again later.');
  }
  const name = error instanceof Error ? error.name : '';
  if (name === 'AbortError' || name === 'TimeoutError') {
    return new ApiError(504, 'The assistant took too long to answer. Please try again.');
  }
  console.error('Assistant request failed:', error);
  return new ApiError(503, 'The assistant could not be reached. Please try again shortly.');
}

export interface ChatReply {
  reply: string;
  /** The reply hit the length limit and stops early. */
  truncated: boolean;
}

/** Ask Gemini for the next assistant message in a conversation. */
export async function chat(messages: ChatMessage[], user?: AssistantUser): Promise<ChatReply> {
  const gemini = getGemini();
  const systemInstruction = await buildSystemInstruction(user);

  let response;
  try {
    response = await gemini.models.generateContent({
      model: env.GEMINI_MODEL,
      contents: toContents(messages),
      config: {
        systemInstruction,
        temperature: 0.5,
        maxOutputTokens: 1024,
        abortSignal: AbortSignal.timeout(TIMEOUT_MS),
        httpOptions: { timeout: TIMEOUT_MS },
      },
    });
  } catch (error) {
    throw toApiError(error);
  }

  const reply = response.text?.trim();
  const finishReason = response.candidates?.[0]?.finishReason;

  if (!reply) {
    // Blocked by a safety filter, or the model returned nothing useful.
    console.warn('Gemini returned no text:', finishReason, response.promptFeedback?.blockReason);
    return {
      reply:
        "Sorry, I can't help with that one. Ask me about waste categories, recycling, or how EcoCollect pickups work.",
      truncated: false,
    };
  }

  return { reply, truncated: finishReason === FinishReason.MAX_TOKENS };
}
