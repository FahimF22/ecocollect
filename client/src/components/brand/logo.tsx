import Link from "next/link";
import { cn } from "@/lib/utils";

/** The EcoCollect mark: an amber leaf on a teal tile (same artwork as the favicon). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-8 shrink-0", className)}>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path
        d="M8.5 22.5C8.5 14.5 14 9 24 8.5c0 9.5-5.5 15-13 15-1.5 0-2.5-.3-2.5-1z"
        className="fill-highlight"
      />
      <path
        d="M11 21.5c3.2-4.4 6.6-7.2 10.5-9.5"
        fill="none"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="stroke-primary"
      />
    </svg>
  );
}

interface LogoProps {
  className?: string;
  /** Light text for dark backgrounds. */
  inverted?: boolean;
  href?: string;
}

export function Logo({ className, inverted, href = "/" }: LogoProps) {
  return (
    <Link
      href={href}
      aria-label="EcoCollect home"
      className={cn("inline-flex items-center gap-2.5 rounded-lg outline-offset-4", className)}
    >
      <LogoMark />
      <span
        className={cn(
          "font-heading text-xl font-bold tracking-tight",
          inverted ? "text-sidebar-foreground" : "text-foreground",
        )}
      >
        Eco<span className={inverted ? "text-highlight" : "text-primary"}>Collect</span>
      </span>
    </Link>
  );
}
