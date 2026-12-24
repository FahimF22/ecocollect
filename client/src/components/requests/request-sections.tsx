import {
  AlertTriangle,
  CalendarClock,
  Camera,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Recycle,
  StickyNote,
} from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { TransactionStatusBadge } from "@/components/dashboard/status-badge";
import { UserAvatar } from "@/components/site/user-menu";
import { formatBDT, formatDate, formatDateTime, formatKg } from "@/lib/format";
import { REQUEST_STATUS_META, TONE_BAR } from "@/lib/status";
import { cn } from "@/lib/utils";
import type { PaymentRecord, PickupRequest, TimelineEntry, UserRef } from "@/types/admin";

export function DetailCard({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border bg-card", className)}>
      <div className="flex items-start justify-between gap-3 border-b px-5 py-4">
        <div>
          <h2 className="font-heading text-lg font-semibold">{title}</h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Row({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Mail;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <div className="text-sm font-medium break-words">{children}</div>
      </div>
    </div>
  );
}

/** Each category with estimated and actual weights, saved price and recycling outcome. */
export function ItemsCard({ request }: { request: PickupRequest }) {
  const collected = request.totalActualWeight != null;
  // Rejected or cancelled before collection: there will be no weighing or bill.
  const pending =
    request.status === "REJECTED" || request.status === "CANCELLED" ? "—" : "After collection";
  return (
    <DetailCard
      title="Waste details"
      description={`${request.items.length} ${request.items.length === 1 ? "category" : "categories"} · prices saved when the request was submitted`}
    >
      <ul className="divide-y">
        {request.items.map((item) => {
          const subtotal =
            (collected ? (item.actualWeight ?? 0) : item.estimatedWeight) * item.unitPrice;
          return (
            <li key={item._id} className="flex gap-3 py-4 first:pt-0 last:pb-0">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                {item.categoryImage && (
                  <Image
                    src={item.categoryImage}
                    alt=""
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <p className="font-medium">{item.categoryName}</p>
                  <p className="font-semibold tabular-nums">{formatBDT(subtotal)}</p>
                </div>
                <p className="text-sm text-muted-foreground tabular-nums">
                  Estimated {formatKg(item.estimatedWeight)}
                  {item.actualWeight != null && (
                    <>
                      {" · "}
                      <span className="font-medium text-foreground">
                        Actual {formatKg(item.actualWeight)}
                      </span>
                    </>
                  )}
                  {" · "}
                  {formatBDT(item.unitPrice)}/kg
                </p>
                {item.description && <p className="text-sm">{item.description}</p>}
                {item.image && (
                  <a
                    href={item.image}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <Camera className="size-3.5" />
                    Customer photo
                  </a>
                )}
                {item.processingStatus === "PROCESSED" && (
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-secondary/50 px-3 py-2 text-xs">
                    <span className="inline-flex items-center gap-1 font-medium text-secondary-foreground">
                      <Recycle className="size-3.5" />
                      Processed
                    </span>
                    <span>Recyclable {formatKg(item.recyclableWeight)}</span>
                    <span>Non-recyclable {formatKg(item.nonRecyclableWeight)}</span>
                    {item.recyclingCenterName && <span>at {item.recyclingCenterName}</span>}
                    {item.processingNotes && (
                      <span className="w-full text-muted-foreground">{item.processingNotes}</span>
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <dl className="mt-5 grid gap-3 rounded-lg bg-muted/50 p-4 text-sm sm:grid-cols-2">
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">Estimated weight</dt>
          <dd className="font-medium tabular-nums">{formatKg(request.totalEstimatedWeight)}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">Estimated fee</dt>
          <dd className="font-medium tabular-nums">{formatBDT(request.estimatedFee)}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">Actual weight</dt>
          <dd className="font-medium tabular-nums">
            {collected ? formatKg(request.totalActualWeight) : pending}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">Final fee</dt>
          <dd className="text-base font-bold tabular-nums">
            {request.finalFee != null ? formatBDT(request.finalFee) : pending}
          </dd>
        </div>
        {request.totalRecyclableWeight != null && (
          <>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Recycled</dt>
              <dd className="font-medium text-emerald-700 tabular-nums">
                {formatKg(request.totalRecyclableWeight)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Not recyclable</dt>
              <dd className="font-medium tabular-nums">
                {formatKg(request.totalNonRecyclableWeight)}
              </dd>
            </div>
          </>
        )}
      </dl>
    </DetailCard>
  );
}

export function PickupCard({ request }: { request: PickupRequest }) {
  const { pickup, schedule } = request;
  return (
    <DetailCard title="Pickup">
      <div className="space-y-4">
        <Row icon={MapPin} label="Address">
          {pickup.address}
          <span className="block font-normal text-muted-foreground">
            {pickup.areaName}, {pickup.city}
          </span>
        </Row>
        <Row icon={CalendarClock} label="Preferred time">
          {formatDate(pickup.preferredDate)} · {pickup.timeSlot}
        </Row>
        {schedule?.confirmedAt && (
          <Row icon={CalendarClock} label="Confirmed schedule">
            <span className="text-primary">
              {formatDate(schedule.date)} · {schedule.timeSlot}
            </span>
          </Row>
        )}
        {pickup.instructions && (
          <Row icon={StickyNote} label="Instructions">
            <span className="font-normal">{pickup.instructions}</span>
          </Row>
        )}
      </div>
    </DetailCard>
  );
}

export function PersonCard({
  title,
  person,
  empty,
}: {
  title: string;
  person: (Partial<UserRef> & { name: string }) | null | undefined;
  empty?: string;
}) {
  return (
    <DetailCard title={title}>
      {person ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <UserAvatar
              user={{ name: person.name, email: person.email ?? "", image: person.image }}
              className="size-10"
            />
            <div className="min-w-0">
              <p className="font-medium">{person.name}</p>
              {person.area && (
                <p className="text-xs text-muted-foreground">
                  {person.area.name}, {person.area.city}
                </p>
              )}
            </div>
          </div>
          {person.phone && (
            <Row icon={Phone} label="Phone">
              <a href={`tel:${person.phone}`} className="hover:text-primary">
                {person.phone}
              </a>
            </Row>
          )}
          {person.email && (
            <Row icon={Mail} label="Email">
              <a href={`mailto:${person.email}`} className="hover:text-primary">
                {person.email}
              </a>
            </Row>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{empty ?? "Not assigned yet"}</p>
      )}
    </DetailCard>
  );
}

export function CollectionCard({ request }: { request: PickupRequest }) {
  const details = request.collectionDetails;
  if (!details?.collectedAt) return null;
  return (
    <DetailCard title="Collection" description={`Collected ${formatDateTime(details.collectedAt)}`}>
      <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
        {details.proofImage && (
          <a
            href={details.proofImage}
            target="_blank"
            rel="noreferrer"
            className="relative block aspect-square overflow-hidden rounded-lg border bg-muted"
          >
            <Image
              src={details.proofImage}
              alt="Collection proof"
              fill
              sizes="160px"
              className="object-cover"
            />
          </a>
        )}
        <div className="text-sm">
          <p className="text-xs text-muted-foreground">Operator notes</p>
          <p>{details.notes || "No notes"}</p>
        </div>
      </div>
    </DetailCard>
  );
}

export function PaymentsCard({ payments }: { payments: PaymentRecord[] | undefined }) {
  return (
    <DetailCard title="Payments" description="Every payment attempt for this request">
      {!payments?.length ? (
        <p className="text-sm text-muted-foreground">No payment attempts yet.</p>
      ) : (
        <ul className="divide-y">
          {payments.map((payment) => (
            <li
              key={payment._id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="font-semibold tabular-nums">{formatBDT(payment.amount)}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {payment.transactionId ? `Txn ${payment.transactionId}` : "No transaction yet"} ·{" "}
                  {formatDateTime(payment.paidAt ?? payment.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <TransactionStatusBadge status={payment.status} />
                {payment.receiptUrl && (
                  <a
                    href={payment.receiptUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Receipt
                    <ExternalLink className="size-3" />
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </DetailCard>
  );
}

const ROLE_NAME: Record<NonNullable<TimelineEntry["byRole"]>, string> = {
  admin: "Admin",
  operator: "Operator",
  customer: "Customer",
  system: "System",
};

export function TimelineCard({ timeline }: { timeline: TimelineEntry[] }) {
  const entries = [...timeline].reverse();
  return (
    <DetailCard title="Status timeline">
      <ol className="relative space-y-5">
        {entries.map((entry, index) => {
          const meta = REQUEST_STATUS_META[entry.status];
          const by = typeof entry.by === "object" && entry.by ? entry.by.name : null;
          return (
            <li key={`${entry.at}-${index}`} className="relative flex gap-3">
              {index < entries.length - 1 && (
                <span
                  className="absolute top-4 bottom-[-1.25rem] left-[5px] w-px bg-border"
                  aria-hidden="true"
                />
              )}
              <span
                className={cn(
                  "relative mt-1 size-[11px] shrink-0 rounded-full ring-4 ring-card",
                  TONE_BAR[meta.tone],
                )}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <p className="font-medium">{meta.label}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(entry.at)}</p>
                </div>
                {entry.note && <p className="text-sm text-muted-foreground">{entry.note}</p>}
                {(by || entry.byRole) && (
                  <p className="text-xs text-muted-foreground/80">
                    by{" "}
                    {by
                      ? `${by} (${ROLE_NAME[entry.byRole ?? "system"]})`
                      : ROLE_NAME[entry.byRole ?? "system"]}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </DetailCard>
  );
}

/** Highlighted reason for a rejected or cancelled request. */
export function ReasonAlert({ request }: { request: PickupRequest }) {
  const reason =
    request.status === "REJECTED"
      ? { title: "Request rejected", text: request.rejectionReason }
      : request.status === "CANCELLED"
        ? { title: "Request cancelled", text: request.cancellationReason || "No reason given" }
        : null;
  if (!reason) return null;
  return (
    <div
      role="alert"
      className="flex gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
      <div className="text-sm">
        <p className="font-medium text-destructive">{reason.title}</p>
        {reason.text && <p className="text-foreground/80">{reason.text}</p>}
      </div>
    </div>
  );
}
