"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FileQuestion,
  RotateCcw,
  Undo2,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { QueryError } from "@/components/dashboard/query-error";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { api, isNotFound } from "@/lib/api";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PaymentDetails } from "@/types/admin";
import { PaymentFacts } from "./payment-details-list";

/** Ask the server again every 2 s, up to this many times, while Stripe is still confirming. */
const MAX_CHECKS = 10;
const SESSION_ID = /^cs_(test|live)_[A-Za-z0-9]+$/;

const TONES = {
  success: "bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400",
  warning: "bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400",
  danger: "bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400",
  info: "bg-sky-100 text-sky-600 dark:bg-sky-950 dark:text-sky-400",
  muted: "bg-muted text-muted-foreground",
};

function ResultShell({
  icon: Icon,
  tone,
  title,
  description,
  children,
  actions,
}: {
  icon: LucideIcon | null;
  tone: keyof typeof TONES;
  title: string;
  description: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-lg">
      <div className="rounded-2xl border bg-card p-6 text-center sm:p-8">
        <motion.span
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
          className={cn(
            "mx-auto mb-5 flex size-16 items-center justify-center rounded-full",
            TONES[tone],
          )}
        >
          {Icon ? <Icon className="size-8" /> : <Spinner className="size-7" />}
        </motion.span>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">{description}</p>
        {children && <div className="mt-6 text-left">{children}</div>}
        {actions && (
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-center">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

const historyButton = (
  <Button variant="outline" asChild>
    <Link href="/dashboard/payments">Payment history</Link>
  </Button>
);

/**
 * Where Stripe sends customers after paying. Arriving here proves nothing: the page
 * asks our API, which checks the session with Stripe before anything is marked paid.
 */
export function PaymentResult() {
  const sessionId = useSearchParams().get("session_id") ?? "";
  const valid = SESSION_ID.test(sessionId);
  const queryClient = useQueryClient();

  const verify = useQuery({
    queryKey: ["payment-verify", sessionId],
    queryFn: () =>
      api<PaymentDetails>("/payments/verify", { query: { session_id: sessionId } }).then(
        (res) => res.data,
      ),
    enabled: valid,
    retry: (count, error) => !isNotFound(error) && count < 2,
    refetchOnWindowFocus: false,
    refetchInterval: (query) =>
      query.state.data?.status === "PENDING" && query.state.dataUpdateCount < MAX_CHECKS
        ? 2000
        : false,
  });

  const status = verify.data?.status;
  useEffect(() => {
    // Dashboards, request pages and counts change once a payment is recorded.
    if (status && status !== "PENDING") queryClient.invalidateQueries({ queryKey: ["customer"] });
  }, [queryClient, status]);

  if (!valid || (verify.isError && isNotFound(verify.error))) {
    return (
      <ResultShell
        icon={FileQuestion}
        tone="muted"
        title="Payment not found"
        description="This link does not point to one of your payments. Your payment history lists every attempt."
        actions={historyButton}
      />
    );
  }

  if (verify.isError) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border bg-card">
        <QueryError error={verify.error} onRetry={() => verify.refetch()} />
      </div>
    );
  }

  const payment = verify.data;
  if (!payment) {
    return (
      <ResultShell
        icon={null}
        tone="muted"
        title="Confirming your payment…"
        description="We are checking the payment with Stripe. This only takes a moment; please keep this page open."
      />
    );
  }

  const requestHref = payment.request ? `/dashboard/requests/${payment.request._id}` : undefined;
  const requestButton = requestHref && (
    <Button asChild>
      <Link href={requestHref}>View request</Link>
    </Button>
  );
  const facts = <PaymentFacts payment={payment} requestHref={requestHref} />;

  switch (payment.status) {
    case "PAID":
      return (
        <ResultShell
          icon={CheckCircle2}
          tone="success"
          title="Payment successful"
          description={
            <>
              Stripe confirmed your payment of {formatBDT(payment.amount)} for{" "}
              <span className="font-mono whitespace-nowrap">{payment.requestNo}</span>. Your waste
              is now on its way to recycling.
            </>
          }
          actions={
            <>
              {historyButton}
              {requestButton}
            </>
          }
        >
          {facts}
          {payment.receiptUrl && (
            <a
              href={payment.receiptUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              View Stripe receipt
              <ExternalLink className="size-3.5" />
            </a>
          )}
        </ResultShell>
      );

    case "PENDING":
      return (
        <ResultShell
          icon={Clock}
          tone="warning"
          title="Payment is being confirmed"
          description="Stripe has not confirmed this payment yet. Your request updates, and you get a notification, as soon as it does."
          actions={
            <>
              {requestButton}
              <Button variant="outline" onClick={() => verify.refetch()}>
                <RotateCcw />
                Check again
              </Button>
            </>
          }
        >
          {facts}
        </ResultShell>
      );

    case "REFUNDED":
      return (
        <ResultShell
          icon={Undo2}
          tone="info"
          title="Already paid, so this was refunded"
          description={payment.failureReason ?? "This request was already paid."}
          actions={
            <>
              {historyButton}
              {requestButton}
            </>
          }
        >
          {facts}
        </ResultShell>
      );

    default:
      return (
        <ResultShell
          icon={XCircle}
          tone="danger"
          title="Payment not completed"
          description={
            <>
              {payment.failureReason ? `${payment.failureReason.replace(/\.$/, "")}. ` : ""}Nothing
              was charged, and you can try again from your request.
            </>
          }
          actions={
            <>
              {historyButton}
              {requestHref && (
                <Button asChild>
                  <Link href={requestHref}>Try again</Link>
                </Button>
              )}
            </>
          }
        />
      );
  }
}
