import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageIntroProps {
  title: string;
  description?: ReactNode;
  /** Buttons shown on the right (below the text on small screens). */
  actions?: ReactNode;
  className?: string;
}

/** Title block at the top of every dashboard page. */
export function PageIntro({ title, description, actions, className }: PageIntroProps) {
  return (
    <div
      className={cn(
        "mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0 space-y-1">
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {description && <p className="max-w-2xl text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
