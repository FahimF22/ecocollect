import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

interface PageHeaderProps {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  /** Current page name for the breadcrumb (Home › name). */
  crumb: string;
  children?: ReactNode;
}

/** Banner at the top of inner public pages. */
export function PageHeader({ eyebrow, title, description, crumb, children }: PageHeaderProps) {
  return (
    <section className="relative overflow-hidden border-b bg-secondary/60">
      <svg
        aria-hidden="true"
        viewBox="0 0 600 600"
        className="pointer-events-none absolute -top-40 -right-32 size-[34rem] text-primary/10"
        fill="none"
        stroke="currentColor"
      >
        {Array.from({ length: 8 }, (_, i) => (
          <circle key={i} cx="300" cy="300" r={50 + i * 32} strokeWidth="1.5" />
        ))}
      </svg>
      <div className="relative container-page py-12 sm:py-16">
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <li>
              <Link href="/" className="hover:text-foreground">
                Home
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="size-3.5" />
            </li>
            <li aria-current="page" className="font-medium text-foreground">
              {crumb}
            </li>
          </ol>
        </nav>
        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-semibold tracking-[0.22em] text-primary uppercase">
            {eyebrow}
          </p>
          <h1 className="text-4xl leading-tight font-extrabold sm:text-5xl">{title}</h1>
          {description && (
            <p className="text-lg leading-relaxed text-muted-foreground">{description}</p>
          )}
        </div>
        {children && <div className="mt-8">{children}</div>}
      </div>
    </section>
  );
}
