"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { QueryError } from "@/components/dashboard/query-error";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { formatBDT, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AdminCategory } from "@/types/admin";

interface PriceHistoryDialogProps {
  categoryId: string | null;
  onOpenChange: (open: boolean) => void;
}

/** Every price a category has had, newest first, with who changed it. */
export function PriceHistoryDialog({ categoryId, onOpenChange }: PriceHistoryDialogProps) {
  const detail = useQuery({
    queryKey: ["admin", "categories", "detail", categoryId],
    queryFn: () => api<AdminCategory>(`/admin/categories/${categoryId}`).then((res) => res.data),
    enabled: categoryId !== null,
  });

  const history = [...(detail.data?.priceHistory ?? [])].reverse();

  return (
    <Dialog open={categoryId !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Price history{detail.data ? `: ${detail.data.name}` : ""}</DialogTitle>
          <DialogDescription>
            Requests keep the price that applied when they were submitted.
          </DialogDescription>
        </DialogHeader>

        {detail.isPending && (
          <div className="space-y-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        )}
        {detail.isError && <QueryError error={detail.error} onRetry={() => detail.refetch()} />}

        {detail.data && (
          <ol className="relative space-y-4 border-l pl-5">
            {history.map((entry, index) => {
              const previous = history[index + 1];
              const diff = previous ? entry.price - previous.price : 0;
              return (
                <li key={`${entry.changedAt}-${index}`} className="relative">
                  <span
                    className={cn(
                      "absolute top-1.5 -left-[1.6rem] size-2.5 rounded-full ring-4 ring-background",
                      index === 0 ? "bg-primary" : "bg-muted-foreground/40",
                    )}
                  />
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-lg font-semibold tabular-nums">
                      {formatBDT(entry.price)}
                      <span className="text-sm font-normal text-muted-foreground"> /kg</span>
                    </p>
                    {previous && diff !== 0 && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-0.5 text-xs font-medium",
                          diff > 0 ? "text-amber-700" : "text-emerald-700",
                        )}
                      >
                        {diff > 0 ? (
                          <ArrowUpRight className="size-3.5" />
                        ) : (
                          <ArrowDownRight className="size-3.5" />
                        )}
                        {formatBDT(Math.abs(diff))}
                      </span>
                    )}
                    {index === 0 && (
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                        Current
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(entry.changedAt)} ·{" "}
                    {previous ? `by ${entry.changedBy?.name ?? "an admin"}` : "Initial price"}
                  </p>
                </li>
              );
            })}
          </ol>
        )}
      </DialogContent>
    </Dialog>
  );
}
