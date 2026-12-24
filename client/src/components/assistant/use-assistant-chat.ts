"use client";

import { useMutation } from "@tanstack/react-query";
import { useCallback, useSyncExternalStore } from "react";
import { api } from "@/lib/api";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** The reply reached the length limit and stops early. */
  truncated?: boolean;
}

interface ChatReply {
  reply: string;
  truncated: boolean;
}

/** Matches the API: longest message, and how much history is sent back. */
export const MAX_MESSAGE_CHARS = 1000;
const MAX_HISTORY = 40;
const STORAGE_KEY = "ecocollect:assistant";

// ---------------------------------------------------------------------------
// One conversation per browser tab, kept in sessionStorage so it survives
// navigation and is shared by the floating chat and the assistant page.
// ---------------------------------------------------------------------------
const EMPTY: ChatMessage[] = [];
const listeners = new Set<() => void>();
let messages: ChatMessage[] | null = null;

function readMessages(): ChatMessage[] {
  if (messages === null) {
    try {
      const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "[]");
      messages = Array.isArray(stored) ? stored : [];
    } catch {
      messages = [];
    }
  }
  return messages ?? EMPTY;
}

function writeMessages(next: ChatMessage[]) {
  messages = next.slice(-MAX_HISTORY);
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  } catch {
    // Storage full or blocked: the chat still works for this page view.
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/** The assistant conversation: send messages, retry a failed one, start over. */
export function useAssistantChat() {
  const history = useSyncExternalStore(subscribe, readMessages, () => EMPTY);

  const reply = useMutation({
    mutationFn: (conversation: ChatMessage[]) =>
      api<ChatReply>("/ai/chat", {
        method: "POST",
        body: { messages: conversation.map(({ role, content }) => ({ role, content })) },
      }).then((res) => res.data),
    onSuccess: (data) =>
      writeMessages([
        ...readMessages(),
        { id: newId(), role: "assistant", content: data.reply, truncated: data.truncated },
      ]),
  });
  const { mutate, reset: resetReply, isPending } = reply;

  const send = useCallback(
    (text: string) => {
      const content = text.trim();
      if (!content || isPending) return false;
      const next = [...readMessages(), { id: newId(), role: "user" as const, content }];
      writeMessages(next);
      mutate(next.slice(-MAX_HISTORY));
      return true;
    },
    [isPending, mutate],
  );

  /** Ask again for the last message after an error. */
  const retry = useCallback(() => {
    const current = readMessages();
    if (current.at(-1)?.role === "user") mutate(current.slice(-MAX_HISTORY));
  }, [mutate]);

  const reset = useCallback(() => {
    writeMessages([]);
    resetReply();
  }, [resetReply]);

  return {
    messages: history,
    send,
    retry,
    reset,
    pending: isPending,
    error: reply.error,
  };
}
