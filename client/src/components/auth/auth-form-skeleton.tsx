import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder with the same layout as the sign-in / register forms. */
export function AuthFormSkeleton({ fields }: { fields: number }) {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading form">
      <div className="space-y-3">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-5 w-72" />
      </div>
      <div className="space-y-6">
        {Array.from({ length: fields }, (_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    </div>
  );
}
