"use client";

import { Bot, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChatPanel } from "./chat-panel";

/** Pages that already show the assistant full size. */
const HIDDEN_ON = ["/dashboard/assistant"];

interface AssistantLauncherProps {
  /** Leave room at the end of the page on phones so the button hides nothing. */
  reserveSpace?: boolean;
}

/** A floating EcoBot button that opens the chat over the page. */
export function AssistantLauncher({ reserveSpace }: AssistantLauncherProps) {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (HIDDEN_ON.includes(pathname)) return null;

  return (
    <>
      {reserveSpace && <div aria-hidden="true" className="h-16 sm:hidden" />}
      <AnimatePresence>
        {open && (
          <motion.div
            id="assistant-panel"
            role="dialog"
            aria-label="EcoBot assistant"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="fixed inset-0 z-50 flex flex-col sm:inset-auto sm:right-5 sm:bottom-24 sm:h-[min(600px,calc(100svh-8rem))] sm:w-96 sm:origin-bottom-right sm:overflow-hidden sm:rounded-2xl sm:border sm:shadow-2xl"
          >
            <ChatPanel
              autoFocus
              className="flex-1"
              headerActions={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setOpen(false)}
                  aria-label="Close assistant"
                >
                  <X />
                </Button>
              }
            />
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="assistant-panel"
        aria-label={open ? "Close EcoBot assistant" : "Ask EcoBot, the recycling assistant"}
        className={
          open
            ? "fixed right-5 bottom-5 z-50 hidden size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105 focus-visible:ring-4 focus-visible:ring-ring/50 focus-visible:outline-none sm:grid"
            : "fixed right-4 bottom-4 z-50 flex size-14 items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105 focus-visible:ring-4 focus-visible:ring-ring/50 focus-visible:outline-none sm:right-5 sm:bottom-5 sm:w-auto sm:pr-5 sm:pl-4"
        }
      >
        {open ? (
          <X className="size-6" />
        ) : (
          <>
            <Bot className="size-6" />
            <span className="hidden text-sm font-semibold sm:inline">Ask EcoBot</span>
          </>
        )}
      </button>
    </>
  );
}
