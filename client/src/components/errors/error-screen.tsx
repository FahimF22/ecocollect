import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";

interface ErrorScreenProps {
  code: string;
  icon: LucideIcon;
  title: string;
  description: string;
  actions: ReactNode;
  /** Small print under the actions, e.g. an error reference. */
  detail?: ReactNode;
}

/** Shared layout for the 404, 403, 401 and 500 pages. */
export function ErrorScreen({
  code,
  icon: Icon,
  title,
  description,
  actions,
  detail,
}: ErrorScreenProps) {
  return (
    <div className="relative flex min-h-svh flex-col overflow-hidden bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-40 mx-auto h-96 max-w-3xl rounded-full bg-secondary blur-3xl"
      />
      <header className="relative container-page py-6">
        <Logo />
      </header>
      <main className="relative container-page flex flex-1 items-center justify-center pb-16">
        <div className="max-w-lg text-center">
          <div className="mx-auto mb-6 grid size-16 place-items-center rounded-2xl bg-primary/10 text-primary">
            <Icon className="size-8" />
          </div>
          <p className="font-heading text-sm font-semibold tracking-[0.25em] text-primary">
            ERROR {code}
          </p>
          <h1 className="mt-3 text-4xl font-bold sm:text-5xl">{title}</h1>
          <p className="mt-4 text-lg text-muted-foreground">{description}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">{actions}</div>
          {detail && <p className="mt-6 text-xs text-muted-foreground">{detail}</p>}
        </div>
      </main>
    </div>
  );
}
