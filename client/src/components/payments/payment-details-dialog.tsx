"use client";

import { useQuery } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { QueryError } from "@/components/dashboard/query-error";
import { RequestStatusBadge, TransactionStatusBadge } from "@/components/dashboard/status-badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { formatBDT, formatDateTime, formatKg } from "@/lib/format";
import type { PaymentDetails } from "@/types/admin";
import { PaymentFacts } from "./payment-details-list";
import type { PaymentScope } from "./payments-list";

interface PaymentDetailsDialogProps {
  paymentId: string;
  scope: PaymentScope;
  onOpenChange: (open: boolean) => void;
}

const SCOPE = {
  customer: {
    path: (id: string) => `/payments/${id}`,
    requestHref: (id: string) => `/dashboard/requests/${id}`,
  },
  admin: {
    path: (id: string) => `/admin/payments/${id}`,
    requestHref: (id: string) => `/admin/requests/${id}`,
  },
};

/** Everything about one payment attempt and the collection it paid for. */
export function PaymentDetailsDialog({
  paymentId,
  scope,
  onOpenChange,
}: PaymentDetailsDialogProps) {
  const config = SCOPE[scope];
  const detail = useQuery({
    queryKey: [scope, "payments", "detail", paymentId],
    queryFn: () => api<PaymentDetails>(config.path(paymentId)).then((res) => res.data),
  });
  const payment = detail.data;
  const request = payment?.request;

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            Payment details
            {payment && <TransactionStatusBadge status={payment.status} />}
          </DialogTitle>
          <DialogDescription>
            {payment
              ? `Payment attempt for ${payment.requestNo}, checked with Stripe.`
              : "Loading payment…"}
          </DialogDescription>
        </DialogHeader>

        {detail.isError ? (
          <QueryError error={detail.error} onRetry={() => detail.refetch()} />
        ) : !payment ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-5 w-full" />
            ))}
          </div>
        ) : (
          <div className="space-y-5">
            {payment.failureReason && (
              <p
                className={
                  payment.status === "REFUNDED"
                    ? "rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-800 dark:bg-sky-950 dark:text-sky-200"
                    : "rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground"
                }
              >
                {payment.failureReason}
              </p>
            )}

            <PaymentFacts
              payment={payment}
              requestHref={request ? config.requestHref(request._id) : undefined}
            />

            {scope === "admin" && (
              <div className="rounded-lg border p-3 text-sm">
                <p className="font-medium">{payment.customer.name}</p>
                <p className="text-muted-foreground">
                  {payment.customer.email}
                  {payment.customer.phone ? ` · ${payment.customer.phone}` : ""}
                </p>
              </div>
            )}

            {request && (
              <div className="rounded-lg border">
                <div className="flex items-center justify-between gap-2 border-b px-3 py-2.5">
                  <p className="text-sm font-semibold">Collection details</p>
                  <RequestStatusBadge status={request.status} />
                </div>
                <ul className="divide-y text-sm">
                  {request.items.map((item) => (
                    <li
                      key={item.categoryName}
                      className="flex items-center justify-between gap-3 px-3 py-2"
                    >
                      <span className="min-w-0">
                        <span className="font-medium">{item.categoryName}</span>
                        <span className="block text-xs text-muted-foreground">
                          {formatKg(item.actualWeight)} × {formatBDT(item.unitPrice)}/kg
                        </span>
                      </span>
                      <span className="tabular-nums">
                        {formatBDT((item.actualWeight ?? 0) * item.unitPrice)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="flex items-center justify-between gap-3 border-t bg-muted/40 px-3 py-2.5 text-sm font-semibold">
                  <span>Final fee · {formatKg(request.totalActualWeight)}</span>
                  <span className="tabular-nums">{formatBDT(request.finalFee)}</span>
                </div>
                <p className="border-t px-3 py-2 text-xs text-muted-foreground">
                  Collected {formatDateTime(request.collectionDetails?.collectedAt)} in{" "}
                  {request.pickup.areaName}
                  {request.operator && typeof request.operator === "object"
                    ? ` by ${request.operator.name}`
                    : ""}
                </p>
              </div>
            )}

            {payment.receiptUrl && (
              <a
                href={payment.receiptUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                View Stripe receipt
                <ExternalLink className="size-3.5" />
              </a>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
