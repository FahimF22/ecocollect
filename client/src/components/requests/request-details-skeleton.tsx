import { Skeleton } from "@/components/ui/skeleton";

function CardSkeleton({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={`rounded-xl border bg-card ${className ?? ""}`}>
      <div className="border-b px-5 py-4">
        <Skeleton className="h-5 w-32" />
      </div>
      <div className="space-y-3 p-5">
        {Array.from({ length: lines }, (_, index) => (
          <Skeleton key={index} className="h-4 w-full last:w-2/3" />
        ))}
      </div>
    </div>
  );
}

/** Placeholder for a request details page while it loads. */
export function RequestDetailsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading request">
      <div className="mb-6 space-y-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <CardSkeleton lines={6} />
          <CardSkeleton lines={4} />
        </div>
        <div className="space-y-6">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    </div>
  );
}
