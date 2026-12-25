"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, PackageCheck, Recycle } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { SectionCard } from "@/components/dashboard/section-card";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/api";
import { formatKg } from "@/lib/format";
import type { PickupRequest, RequestItem } from "@/types/admin";
import { ProcessItemDialog } from "./process-item-dialog";

/**
 * Each collected category with its recycling status; pending ones can be recorded once
 * paid. When every category is processed, the operator marks the request as completed.
 */
export function RecyclingCard({ request, compact }: { request: PickupRequest; compact?: boolean }) {
  const queryClient = useQueryClient();
  const [item, setItem] = useState<RequestItem | null>(null);
  const [confirming, setConfirming] = useState(false);
  const done = request.items.filter((entry) => entry.processingStatus === "PROCESSED").length;
  const canProcess = request.status === "PAID";
  const canComplete = canProcess && done === request.items.length;

  const complete = useMutation({
    mutationFn: () =>
      api<PickupRequest>(`/operator/requests/${request._id}/complete`, { method: "PATCH" }),
    onSuccess: (res) => {
      toast.success(`${request.requestNo} completed. The customer has been notified.`);
      queryClient.setQueryData(["operator", "requests", "detail", request._id], res.data);
      queryClient.invalidateQueries({ queryKey: ["operator"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const list = (
    <ul className="divide-y">
      {request.items.map((entry) => {
        const processed = entry.processingStatus === "PROCESSED";
        return (
          <li key={entry._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <div className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-muted">
              {entry.categoryImage && (
                <Image
                  src={entry.categoryImage}
                  alt=""
                  fill
                  sizes="40px"
                  className="object-cover"
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{entry.categoryName}</p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {processed
                  ? `${formatKg(entry.recyclableWeight)} recycled · ${formatKg(entry.nonRecyclableWeight)} not${entry.recyclingCenterName ? ` · ${entry.recyclingCenterName}` : ""}`
                  : `${formatKg(entry.actualWeight)} collected`}
              </p>
            </div>
            {processed ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="size-4" />
                Processed
              </span>
            ) : canProcess ? (
              <Button size="sm" onClick={() => setItem(entry)}>
                <Recycle />
                Record
              </Button>
            ) : (
              <span className="text-xs text-muted-foreground">Pending</span>
            )}
          </li>
        );
      })}
    </ul>
  );

  const completeBar = canComplete && (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/50 px-4 py-3">
      <p className="text-sm text-muted-foreground">
        Every category is processed. Complete the request to notify the customer.
      </p>
      <Button size="sm" onClick={() => setConfirming(true)}>
        <PackageCheck />
        Mark as completed
      </Button>
    </div>
  );

  return (
    <>
      {compact ? (
        <>
          {list}
          {completeBar}
        </>
      ) : (
        <SectionCard
          title="Recycling"
          description={`${done} of ${request.items.length} categories processed`}
        >
          {list}
          {completeBar}
        </SectionCard>
      )}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Complete ${request.requestNo}?`}
        description="The customer is notified and sees the recycling results on their request. A completed request can't be changed."
        confirmLabel="Mark as completed"
        onConfirm={() => complete.mutateAsync()}
      />
      {item && (
        <ProcessItemDialog
          request={request}
          item={item}
          open
          onOpenChange={(open) => !open && setItem(null)}
        />
      )}
    </>
  );
}
