"use client";

import { AlertCircle, Bot, RotateCcw, SendHorizontal, SquarePen } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { MessageContent } from "./message-content";
import { MAX_MESSAGE_CHARS, useAssistantChat } from "./use-assistant-chat";

const SUGGESTIONS = [
  "Which waste types do you accept?",
  "Where does a greasy pizza box go?",
  "How is plastic recycled?",
  "How do I request a pickup?",
  "What happens after I submit a request?",
  "Tips to reduce waste at home",
];

function TypingIndicator() {
  return (
    <div className="flex items-end gap-2.5">
      <BotAvatar />
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-muted px-4 py-3.5">
        {[0, 1, 2].map((dot) => (
          <span
            key={dot}
            className="size-1.5 animate-bounce rounded-full bg-muted-foreground/70 motion-reduce:animate-none"
            style={{ animationDelay: `${dot * 150}ms` }}
          />
        ))}
        <span className="sr-only">EcoBot is typing</span>
      </div>
    </div>
  );
}

function BotAvatar() {
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
      <Bot className="size-4" />
    </span>
  );
}

interface ChatPanelProps {
  /** Focus the message box when the panel appears. */
  autoFocus?: boolean;
  /** Extra controls for the header (e.g. a close button). */
  headerActions?: React.ReactNode;
  className?: string;
}

/** The EcoBot conversation: messages, suggestions, typing state, errors and the message box. */
export function ChatPanel({ autoFocus, headerActions, className }: ChatPanelProps) {
  const { messages, send, retry, reset, pending, error } = useAssistantChat();
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const tooLong = draft.length > MAX_MESSAGE_CHARS;
  const canSend = draft.trim().length > 0 && !tooLong && !pending;

  // Keep the newest message in view.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages.length, pending, error]);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const submit = (text: string) => {
    if (send(text)) setDraft("");
    inputRef.current?.focus();
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (canSend) submit(draft);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (canSend) submit(draft);
    }
  };

  return (
    <div className={cn("flex min-h-0 flex-col bg-card", className)}>
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <BotAvatar />
        <div className="min-w-0 flex-1">
          <p className="font-heading leading-tight font-semibold">EcoBot</p>
          <p className="truncate text-xs text-muted-foreground">Waste &amp; recycling assistant</p>
        </div>
        {messages.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={reset}
            disabled={pending}
            className="text-muted-foreground"
          >
            <SquarePen />
            New chat
          </Button>
        )}
        {headerActions}
      </div>

      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto px-4 py-5"
        role="log"
        aria-live="polite"
        aria-label="Conversation with EcoBot"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col justify-end gap-5">
            <div className="flex items-end gap-2.5">
              <BotAvatar />
              <div className="rounded-2xl rounded-bl-md bg-muted px-4 py-3 text-sm">
                <p>
                  Hi! I&apos;m <strong>EcoBot</strong>. Ask me which category your waste belongs to,
                  how recycling works, or how to book a pickup with EcoCollect.
                </p>
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">Try asking</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => submit(suggestion)}
                    className="rounded-full border bg-background px-3 py-1.5 text-left text-sm transition-colors hover:border-primary/40 hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <ol className="space-y-4">
            {messages.map((message) =>
              message.role === "user" ? (
                <li key={message.id} className="flex justify-end">
                  <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-sm break-words whitespace-pre-wrap text-primary-foreground">
                    {message.content}
                  </p>
                </li>
              ) : (
                <li key={message.id} className="flex items-end gap-2.5">
                  <BotAvatar />
                  <div className="max-w-[85%] min-w-0 rounded-2xl rounded-bl-md bg-muted px-4 py-3 text-sm break-words">
                    <MessageContent text={message.content} />
                    {message.truncated && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        The answer was cut short. Ask me to continue.
                      </p>
                    )}
                  </div>
                </li>
              ),
            )}
            {pending && (
              <li>
                <TypingIndicator />
              </li>
            )}
            {error && !pending && (
              <li
                role="alert"
                className="flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm sm:flex-row sm:items-center"
              >
                <div className="flex flex-1 items-start gap-2">
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
                  <p>{errorMessage(error, "EcoBot couldn't answer. Please try again.")}</p>
                </div>
                <Button type="button" size="sm" variant="outline" onClick={retry}>
                  <RotateCcw />
                  Try again
                </Button>
              </li>
            )}
          </ol>
        )}
      </div>

      <form onSubmit={onSubmit} className="border-t p-3">
        <div className="flex items-end gap-2 rounded-xl border bg-background p-1.5 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
          <label htmlFor="assistant-message" className="sr-only">
            Message EcoBot
          </label>
          <textarea
            id="assistant-message"
            ref={inputRef}
            rows={1}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ask about waste or recycling…"
            aria-invalid={tooLong || undefined}
            className="field-sizing-content max-h-32 min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-base outline-none placeholder:text-muted-foreground sm:text-sm"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!canSend}
            aria-label="Send message"
            className="shrink-0"
          >
            <SendHorizontal />
          </Button>
        </div>
        <div className="mt-1.5 flex justify-between gap-3 px-1 text-[11px] text-muted-foreground">
          <p>EcoBot can make mistakes and can&apos;t see your requests or payments.</p>
          {draft.length > MAX_MESSAGE_CHARS - 200 && (
            <p className={cn("shrink-0 tabular-nums", tooLong && "font-medium text-destructive")}>
              {draft.length}/{MAX_MESSAGE_CHARS}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
