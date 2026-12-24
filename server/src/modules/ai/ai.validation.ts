import { z } from 'zod';

export const AI_LIMITS = {
  /** Longest single message a user can send. */
  maxMessageChars: 1000,
  /** Longest assistant reply the client may send back as history. */
  maxReplyChars: 6000,
  /** Messages the client may send; only the latest `contextMessages` reach the model. */
  maxMessages: 40,
  contextMessages: 12,
} as const;

const chatMessage = z.discriminatedUnion('role', [
  z.object({
    role: z.literal('user'),
    content: z
      .string()
      .trim()
      .min(1, 'Type a message first')
      .max(
        AI_LIMITS.maxMessageChars,
        `Keep messages under ${AI_LIMITS.maxMessageChars} characters`,
      ),
  }),
  z.object({
    role: z.literal('assistant'),
    content: z.string().trim().min(1).max(AI_LIMITS.maxReplyChars),
  }),
]);

export const chatSchema = z.object({
  messages: z
    .array(chatMessage, { error: 'Send at least one message' })
    .min(1, 'Send at least one message')
    .max(AI_LIMITS.maxMessages, 'This conversation is too long. Start a new chat to continue.')
    .refine((messages) => messages.at(-1)?.role === 'user', 'The last message must be yours'),
});

export type ChatMessage = z.infer<typeof chatMessage>;
export type ChatInput = z.infer<typeof chatSchema>;
