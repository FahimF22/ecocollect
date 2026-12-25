"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PaymentStatusBadge, RequestStatusBadge } from "@/components/dashboard/status-badge";
import { TableSkeleton } from "@/components/dashboard/table-skeleton";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatBDT, formatDate, formatKg } from "@/lib/format";
import type { PickupRequest } from "@/types/admin";

interface RequestsTableProps {
  requests: PickupRequest[];
  loading: boolean;
  /** Details page for a request in the current dashboard. */
  hrefFor: (id: string) => string;
  showCustomer?: boolean;
  showOperator?: boolean;
}

/** The final fee once it exists, otherwise the estimate. */
function Fee({ request }: { request: PickupRequest }) {
  const final = request.finalFee != null;
  return (
    <div className="text-right">
      <p className="font-medium tabular-nums">
        {formatBDT(final ? request.finalFee : request.estimatedFee)}
      </p>
      <p className="text-xs text-muted-foreground">{final ? "final" : "estimated"}</p>
    </div>
  );
}

const categoryNames = (request: PickupRequest) =>
  request.items.map((item) => item.categoryName).join(", ");

const weight = (request: PickupRequest) =>
  request.totalActualWeight != null
    ? formatKg(request.totalActualWeight)
    : `~${formatKg(request.totalEstimatedWeight)}`;

/** Request list for any dashboard: a table on wide screens, cards on phones. */
export function RequestsTable({
  requests,
  loading,
  hrefFor,
  showCustomer,
  showOperator,
}: RequestsTableProps) {
  const router = useRouter();
  const columns = 5 + (showCustomer ? 1 : 0) + (showOperator ? 1 : 0);

  return (
    <>
      <ul className="divide-y md:hidden">
        {loading
          ? Array.from({ length: 4 }, (_, i) => (
              <li key={i} className="space-y-2 p-4">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-3/4" />
                <Skeleton className="h-3 w-1/3" />
              </li>
            ))
          : requests.map((request) => (
              <li key={request._id}>
                <Link
                  href={hrefFor(request._id)}
                  className="flex items-center gap-3 p-4 transition-colors hover:bg-muted/50"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-semibold">{request.requestNo}</span>
                      <RequestStatusBadge status={request.status} />
                    </div>
                    <p className="truncate text-sm">{categoryNames(request)}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {request.pickup.address}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {showCustomer && `${request.customerSnapshot.name} · `}
                      {request.pickup.areaName} · {formatDate(request.pickup.preferredDate)} ·{" "}
                      {weight(request)}
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium tabular-nums">
                        {formatBDT(request.finalFee ?? request.estimatedFee)}
                      </span>
                      <PaymentStatusBadge status={request.paymentStatus} />
                    </div>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
      </ul>

      <Table className="hidden md:table">
        <TableHeader>
          <TableRow className="bg-muted/50 hover:bg-muted/50">
            <TableHead className="pl-4">Request</TableHead>
            {showCustomer && <TableHead>Customer</TableHead>}
            <TableHead>Waste</TableHead>
            <TableHead>Pickup</TableHead>
            {showOperator && <TableHead>Operator</TableHead>}
            <TableHead className="text-right">Fee</TableHead>
            <TableHead className="pr-4">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableSkeleton columns={columns} />
          ) : (
            requests.map((request) => (
              <TableRow
                key={request._id}
                className="cursor-pointer"
                onClick={() => router.push(hrefFor(request._id))}
              >
                <TableCell className="pl-4">
                  <Link
                    href={hrefFor(request._id)}
                    onClick={(event) => event.stopPropagation()}
                    className="font-mono text-sm font-semibold hover:text-primary hover:underline"
                  >
                    {request.requestNo}
                  </Link>
                  <p className="text-xs text-muted-foreground">{formatDate(request.createdAt)}</p>
                </TableCell>
                {showCustomer && (
                  <TableCell>
                    <p className="font-medium">{request.customerSnapshot.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {request.customerSnapshot.phone}
                    </p>
                  </TableCell>
                )}
                <TableCell className="max-w-56">
                  <p className="truncate">{categoryNames(request)}</p>
                  <p className="text-xs text-muted-foreground">{weight(request)}</p>
                </TableCell>
                <TableCell className="max-w-60">
                  <p>
                    {request.pickup.areaName}, {request.pickup.city}
                  </p>
                  <p
                    className="truncate text-xs text-muted-foreground"
                    title={request.pickup.address}
                  >
                    {request.pickup.address}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(request.schedule?.date ?? request.pickup.preferredDate)} ·{" "}
                    {request.schedule?.timeSlot ?? request.pickup.timeSlot}
                  </p>
                </TableCell>
                {showOperator && (
                  <TableCell>
                    {request.operator ? (
                      request.operator.name
                    ) : (
                      <span className="text-muted-foreground">Not assigned</span>
                    )}
                  </TableCell>
                )}
                <TableCell>
                  <Fee request={request} />
                </TableCell>
                <TableCell className="pr-4">
                  <div className="flex flex-col items-start gap-1">
                    <RequestStatusBadge status={request.status} />
                    <PaymentStatusBadge status={request.paymentStatus} />
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </>
  );
}
