import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  className?: string;
  /** Light text for dark sections. */
  inverted?: boolean;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  className,
  inverted,
}: SectionHeadingProps) {
  return (
    <div
      className={cn("max-w-2xl space-y-4", align === "center" && "mx-auto text-center", className)}
    >
      <p
        className={cn(
          "inline-flex items-center gap-2 text-xs font-semibold tracking-[0.22em] uppercase",
          inverted ? "text-highlight" : "text-primary",
        )}
      >
        <span className={cn("h-px w-6", inverted ? "bg-highlight" : "bg-primary")} />
        {eyebrow}
      </p>
      <h2
        className={cn(
          "text-3xl leading-tight font-bold sm:text-4xl",
          inverted ? "text-white" : "text-foreground",
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            "text-lg leading-relaxed",
            inverted ? "text-sidebar-foreground/75" : "text-muted-foreground",
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
