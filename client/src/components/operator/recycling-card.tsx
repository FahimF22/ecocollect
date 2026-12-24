"use client";

import { CheckCircle2, Recycle } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { SectionCard } from "@/components/dashboard/section-card";
import { Button } from "@/components/ui/button";
import { formatKg } from "@/lib/format";
import type { PickupRequest, RequestItem } from "@/types/admin";
import { ProcessItemDialog } from "./process-item-dialog";

/** Each collected category with its recycling status; pending ones can be recorded once paid. */
export function RecyclingCard({ request, compact }: { request: PickupRequest; compact?: boolean }) {
  const [item, setItem] = useState<RequestItem | null>(null);
  const done = request.items.filter((entry) => entry.processingStatus === "PROCESSED").length;
  const canProcess = request.status === "PAID";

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

  return (
    <>
      {compact ? (
        list
      ) : (
        <SectionCard
          title="Recycling"
          description={`${done} of ${request.items.length} categories processed`}
        >
          {list}
        </SectionCard>
      )}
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
