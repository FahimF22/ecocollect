import Link from "next/link";
import type { ReactNode } from "react";
import { CopyButton } from "@/components/dashboard/copy-button";
import { formatBDT, formatDateTime } from "@/lib/format";
import type { PaymentDetails } from "@/types/admin";
import { methodLabel } from "./payment-format";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right text-sm font-medium">{children}</dd>
    </div>
  );
}

/** Key facts of one payment, as label/value rows. */
export function PaymentFacts({
  payment,
  requestHref,
}: {
  payment: PaymentDetails;
  requestHref?: string;
}) {
  return (
    <dl className="divide-y">
      <Row label="Amount">
        <span className="tabular-nums">{formatBDT(payment.amount)}</span>
      </Row>
      <Row label="Request">
        {requestHref ? (
          <Link href={requestHref} className="font-mono text-primary hover:underline">
            {payment.requestNo}
          </Link>
        ) : (
          <span className="font-mono">{payment.requestNo}</span>
        )}
      </Row>
      <Row label="Transaction ID">
        {payment.transactionId ? (
          <span className="inline-flex max-w-full items-center gap-1">
            <span className="truncate font-mono text-xs">{payment.transactionId}</span>
            <CopyButton value={payment.transactionId} label="Copy transaction ID" />
          </span>
        ) : (
          <span className="text-muted-foreground">Not created yet</span>
        )}
      </Row>
      <Row label="Method">{methodLabel(payment)}</Row>
      <Row label="Started">{formatDateTime(payment.createdAt)}</Row>
      {payment.paidAt && <Row label="Paid">{formatDateTime(payment.paidAt)}</Row>}
      {payment.refundedAt && <Row label="Refunded">{formatDateTime(payment.refundedAt)}</Row>}
    </dl>
  );
}
