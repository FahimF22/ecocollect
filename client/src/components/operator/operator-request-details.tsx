"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarCheck,
  CalendarClock,
  CreditCard,
  FileQuestion,
  Scale,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { QueryError } from "@/components/dashboard/query-error";
import { PaymentStatusBadge, RequestStatusBadge } from "@/components/dashboard/status-badge";
import { RequestDetailsSkeleton } from "@/components/requests/request-details-skeleton";
import { RequestProgress } from "@/components/requests/request-progress";
import {
  CollectionCard,
  ItemsCard,
  PaymentsCard,
  PersonCard,
  PickupCard,
  ReasonAlert,
  TimelineCard,
} from "@/components/requests/request-sections";
import { Button } from "@/components/ui/button";
import { api, isNotFound } from "@/lib/api";
import { formatBDT, formatDateTime } from "@/lib/format";
import type { PickupRequest } from "@/types/admin";
import { CollectDialog } from "./collect-dialog";
import { RecyclingCard } from "./recycling-card";
import { ScheduleDialog } from "./schedule-dialog";

/** What the operator should do next, shown above the details. */
function NextStep({ request }: { request: PickupRequest }) {
  const message: Partial<Record<PickupRequest["status"], { icon: typeof Scale; text: string }>> = {
    APPROVED: {
      icon: CalendarClock,
      text: "Call the customer and confirm the pickup date and time.",
    },
    SCHEDULED: {
      icon: Scale,
      text: "On pickup day, weigh each category and record the collection.",
    },
    AWAITING_PAYMENT: {
      icon: CreditCard,
      text: `Waiting for the customer to pay ${formatBDT(request.finalFee)}. Recycling opens after payment.`,
    },
    PAID: {
      icon: CalendarCheck,
      text: "Payment received. Record how each category was recycled, then mark the request as completed.",
    },
  };
  const step = message[request.status];
  if (!step) return null;
  return (
    <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm">
      <step.icon className="mt-0.5 size-4 shrink-0 text-primary" />
      <p>{step.text}</p>
    </div>
  );
}

/** An assigned request with the actions for its current step. */
export function OperatorRequestDetails() {
  const { id } = useParams<{ id: string }>();
  const [dialog, setDialog] = useState<"schedule" | "collect" | null>(null);

  const detail = useQuery({
    queryKey: ["operator", "requests", "detail", id],
    queryFn: () => api<PickupRequest>(`/operator/requests/${id}`).then((res) => res.data),
  });

  const backLink = (
    <Link
      href="/operator/requests"
      className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="size-4" />
      Assigned requests
    </Link>
  );

  if (detail.isError) {
    return (
      <>
        {backLink}
        <div className="rounded-xl border bg-card">
          {isNotFound(detail.error) ? (
            <EmptyState
              icon={FileQuestion}
              title="Request not found"
              description="It may have been reassigned to another operator."
            />
          ) : (
            <QueryError error={detail.error} onRetry={() => detail.refetch()} />
          )}
        </div>
      </>
    );
  }

  const request = detail.data;
  if (!request) {
    return (
      <>
        {backLink}
        <RequestDetailsSkeleton />
      </>
    );
  }

  const customer = typeof request.customer === "object" ? request.customer : null;
  const showRecycling = request.status === "PAID" || request.status === "COMPLETED";

  return (
    <>
      {backLink}

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-mono text-2xl font-bold tracking-tight sm:text-3xl">
              {request.requestNo}
            </h1>
            <RequestStatusBadge status={request.status} />
            <PaymentStatusBadge status={request.paymentStatus} />
          </div>
          <p className="text-sm text-muted-foreground">
            Submitted {formatDateTime(request.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {request.status === "APPROVED" && (
            <Button onClick={() => setDialog("schedule")}>
              <CalendarCheck />
              Confirm schedule
            </Button>
          )}
          {request.status === "SCHEDULED" && (
            <>
              <Button variant="outline" onClick={() => setDialog("schedule")}>
                <CalendarClock />
                Reschedule
              </Button>
              <Button onClick={() => setDialog("collect")}>
                <Scale />
                Record collection
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="space-y-6">
        <ReasonAlert request={request} />
        <NextStep request={request} />
        <RequestProgress request={request} />

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="min-w-0 space-y-6 lg:col-span-2">
            {showRecycling && <RecyclingCard request={request} />}
            <ItemsCard request={request} />
            <CollectionCard request={request} />
            <PaymentsCard payments={request.payments} />
          </div>
          <div className="min-w-0 space-y-6">
            <PickupCard request={request} />
            <PersonCard
              title="Customer"
              person={{
                ...(customer ?? {}),
                name: customer?.name ?? request.customerSnapshot.name,
                phone: request.customerSnapshot.phone || customer?.phone,
              }}
            />
            <TimelineCard timeline={request.timeline} />
          </div>
        </div>
      </div>

      {dialog === "schedule" && (
        <ScheduleDialog request={request} open onOpenChange={(open) => !open && setDialog(null)} />
      )}
      {dialog === "collect" && (
        <CollectDialog request={request} open onOpenChange={(open) => !open && setDialog(null)} />
      )}
    </>
  );
}
