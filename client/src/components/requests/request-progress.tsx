import { Check } from "lucide-react";
import { formatDateTime } from "@/lib/format";
import { REQUEST_STATUS_META, type RequestStatus } from "@/lib/status";
import { cn } from "@/lib/utils";
import type { PickupRequest } from "@/types/admin";

/** The normal path of a request, in order. Rejected and cancelled requests leave it. */
const FLOW = [
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
] as const satisfies readonly RequestStatus[];

type FlowStatus = (typeof FLOW)[number];

const HINT: Record<FlowStatus, string> = {
  REQUESTED: "Waiting for approval",
  APPROVED: "Operator assigned",
  SCHEDULED: "Pickup time confirmed",
  COLLECTED: "Collected and weighed",
  AWAITING_PAYMENT: "Final fee ready",
  PAID: "Payment received",
  COMPLETED: "Sorted and recycled",
};

/** When the request last entered each status, from its timeline. */
const reachedAt = (request: PickupRequest) => {
  const times = new Map<RequestStatus, string>();
  for (const entry of request.timeline) times.set(entry.status, entry.at);
  return times;
};

/** Where the request is on its way from request to recycling. */
export function RequestProgress({ request }: { request: PickupRequest }) {
  const current = FLOW.indexOf(request.status as FlowStatus);
  if (current < 0) return null; // rejected or cancelled: shown as an alert instead
  const times = reachedAt(request);

  return (
    <section className="rounded-xl border bg-card p-5" aria-label="Request progress">
      <ol className="grid gap-4 md:grid-cols-7 md:gap-0">
        {FLOW.map((status, index) => {
          const done = index < current || request.status === "COMPLETED";
          const active = index === current && request.status !== "COMPLETED";
          const at = index <= current ? times.get(status) : undefined;
          return (
            <li
              key={status}
              className="relative flex gap-3 md:flex-col md:items-center md:gap-2 md:px-1 md:text-center"
              aria-current={active ? "step" : undefined}
            >
              {index < FLOW.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-8 bottom-[-1rem] left-[15px] w-0.5 md:top-[15px] md:bottom-auto md:left-[calc(50%+18px)] md:h-0.5 md:w-[calc(100%-36px)]",
                    index < current ? "bg-primary" : "bg-border",
                  )}
                />
              )}
              <span
                className={cn(
                  "relative z-10 grid size-8 shrink-0 place-items-center rounded-full border-2 text-xs font-semibold",
                  done && "border-primary bg-primary text-primary-foreground",
                  active && "border-primary bg-card text-primary",
                  !done && !active && "border-border bg-card text-muted-foreground",
                )}
              >
                {done ? (
                  <Check className="size-4" />
                ) : active ? (
                  <span className="relative flex size-2.5">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:animate-none" />
                    <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
                  </span>
                ) : (
                  index + 1
                )}
              </span>
              <span className="min-w-0 pt-1 md:pt-0">
                <span
                  className={cn(
                    "block text-sm leading-tight",
                    active ? "font-semibold" : done ? "font-medium" : "text-muted-foreground",
                  )}
                >
                  {REQUEST_STATUS_META[status].label}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {at ? formatDateTime(at) : HINT[status]}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
