import { REQUEST_STATUSES, REQUEST_STATUS_META, TONE_BAR } from "@/lib/status";
import { cn } from "@/lib/utils";
import type { StatusCounts } from "@/types/admin";

/** Horizontal bars with the number of requests in each status that has any. */
export function StatusBreakdown({
  counts,
  empty = "No requests yet.",
}: {
  counts: StatusCounts;
  empty?: string;
}) {
  const present = REQUEST_STATUSES.filter((status) => counts[status]);
  if (present.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>;

  const max = Math.max(1, ...present.map((status) => counts[status] ?? 0));
  return (
    <ul className="space-y-3">
      {present.map((status) => {
        const meta = REQUEST_STATUS_META[status];
        const count = counts[status] ?? 0;
        return (
          <li key={status}>
            <div className="mb-1 flex justify-between text-sm">
              <span>{meta.label}</span>
              <span className="font-medium tabular-nums">{count}</span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-muted"
              role="img"
              aria-label={`${meta.label}: ${count}`}
            >
              <div
                className={cn("h-full rounded-full", TONE_BAR[meta.tone])}
                style={{ width: `${(count / max) * 100}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
