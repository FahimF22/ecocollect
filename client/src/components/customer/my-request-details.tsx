"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, FileQuestion, XCircle } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useState } from "react";
import { CancelRequestDialog } from "@/components/customer/cancel-request-dialog";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PayNowCard } from "@/components/payments/pay-now-card";
import { PaymentReturnHandler } from "@/components/payments/payment-return-handler";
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
import { formatDateTime } from "@/lib/format";
import { PRE_COLLECTION } from "@/lib/status";
import type { PickupRequest } from "@/types/admin";

const OPERATOR_HINT: Partial<Record<PickupRequest["status"], string>> = {
  REQUESTED: "An operator is assigned when an admin approves your request",
  REJECTED: "No operator was assigned",
  CANCELLED: "No operator was assigned",
};

/** One of the customer's own requests: progress, details, payments and timeline. */
export function MyRequestDetails() {
  const { id } = useParams<{ id: string }>();
  const [cancelOpen, setCancelOpen] = useState(false);

  const detail = useQuery({
    queryKey: ["customer", "requests", "detail", id],
    queryFn: () => api<PickupRequest>(`/requests/${id}`).then((res) => res.data),
  });

  const backLink = (
    <Link
      href="/dashboard/requests"
      className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="size-4" />
      My requests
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
              description="It may have been removed, or it belongs to another account."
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

  const canCancel = PRE_COLLECTION.includes(request.status);

  return (
    <>
      <Suspense fallback={null}>
        <PaymentReturnHandler />
      </Suspense>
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
        {canCancel && (
          <Button variant="outline" onClick={() => setCancelOpen(true)}>
            <XCircle />
            Cancel request
          </Button>
        )}
      </div>

      <div className="space-y-6">
        <ReasonAlert request={request} />
        {request.status === "AWAITING_PAYMENT" && <PayNowCard request={request} />}
        <RequestProgress request={request} />

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="min-w-0 space-y-6 lg:col-span-2">
            <ItemsCard request={request} />
            <CollectionCard request={request} />
            <PaymentsCard payments={request.payments} />
          </div>
          <div className="min-w-0 space-y-6">
            <PickupCard request={request} />
            <PersonCard
              title="Your operator"
              person={request.operator}
              empty={OPERATOR_HINT[request.status]}
            />
            <TimelineCard timeline={request.timeline} />
          </div>
        </div>
      </div>

      {cancelOpen && <CancelRequestDialog request={request} open onOpenChange={setCancelOpen} />}
    </>
  );
}
