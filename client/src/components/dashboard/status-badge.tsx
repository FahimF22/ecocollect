import {
  PAYMENT_STATUS_META,
  REQUEST_STATUS_META,
  TONE_CLASSES,
  TRANSACTION_STATUS_META,
  type PaymentStatus,
  type RequestStatus,
  type TransactionStatus,
} from "@/lib/status";
import { cn } from "@/lib/utils";

function Pill({ label, className }: { label: string; className: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
      {label}
    </span>
  );
}

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const meta = REQUEST_STATUS_META[status];
  return <Pill label={meta.label} className={TONE_CLASSES[meta.tone]} />;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const meta = PAYMENT_STATUS_META[status];
  return <Pill label={meta.label} className={TONE_CLASSES[meta.tone]} />;
}

export function TransactionStatusBadge({ status }: { status: TransactionStatus }) {
  const meta = TRANSACTION_STATUS_META[status];
  return <Pill label={meta.label} className={TONE_CLASSES[meta.tone]} />;
}

export function ActiveBadge({ active }: { active: boolean }) {
  return (
    <Pill
      label={active ? "Active" : "Inactive"}
      className={TONE_CLASSES[active ? "success" : "muted"]}
    />
  );
}
