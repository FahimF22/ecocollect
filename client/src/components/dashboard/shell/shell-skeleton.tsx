import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

/** Shown while the session is checked, before the real dashboard frame renders. */
export function ShellSkeleton() {
  return (
    <div className="min-h-dvh bg-muted/40" aria-busy="true" aria-label="Loading dashboard">
      <div className="fixed inset-y-0 left-0 hidden w-64 space-y-6 bg-sidebar p-5 lg:block">
        <Skeleton className="h-8 w-36 bg-sidebar-accent" />
        <div className="space-y-2 pt-4">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-9 w-full bg-sidebar-accent/70" />
          ))}
        </div>
      </div>
      <div className="lg:pl-64">
        <div className="flex h-16 items-center justify-between border-b bg-background px-4 sm:px-6 lg:px-8">
          <Skeleton className="h-6 w-40" />
          <div className="flex gap-2">
            <Skeleton className="size-9 rounded-full" />
            <Skeleton className="size-9 rounded-full" />
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <DashboardSkeleton />
        </div>
      </div>
    </div>
  );
}
