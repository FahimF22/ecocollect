"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, CreditCard, Eye, Wallet, XCircle } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/dashboard/empty-state";
import { FilterSelect, ListToolbar, SearchInput } from "@/components/dashboard/list-controls";
import { PageIntro } from "@/components/dashboard/page-intro";
import { PaginationBar } from "@/components/dashboard/pagination-bar";
import { QueryError } from "@/components/dashboard/query-error";
import { StatCard } from "@/components/dashboard/stat-card";
import { TransactionStatusBadge } from "@/components/dashboard/status-badge";
import { TableSkeleton } from "@/components/dashboard/table-skeleton";
import { StatusTabs } from "@/components/requests/status-tabs";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api } from "@/lib/api";
import { formatBDT, formatDateTime, formatNumber } from "@/lib/format";
import { useListParams } from "@/lib/hooks/use-list-params";
import { TRANSACTION_STATUSES, TRANSACTION_STATUS_META } from "@/lib/status";
import type { PaymentListItem, PaymentSummary } from "@/types/admin";
import { PaymentDetailsDialog } from "./payment-details-dialog";
import { methodLabel, paymentDate } from "./payment-format";

export type PaymentScope = "customer" | "admin";

const SCOPE = {
  customer: {
    api: "/payments",
    title: "Payments",
    description: "Every payment you started for a collection, checked with Stripe.",
    requestHref: (id: string) => `/dashboard/requests/${id}`,
    empty: "When a collection is weighed and billed, you can pay it online and it shows up here.",
  },
  admin: {
    api: "/admin/payments",
    title: "Payments",
    description: "All customer payments and attempts, as recorded from Stripe.",
    requestHref: (id: string) => `/admin/requests/${id}`,
    empty: "Customer payments appear here once a billed collection is paid online.",
  },
} as const;

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "createdAt:asc", label: "Oldest first" },
  { value: "amount:desc", label: "Amount (high to low)" },
  { value: "amount:asc", label: "Amount (low to high)" },
];

const DEFAULTS = { search: "", status: "all", sort: "createdAt:desc", view: "" };

const customerName = (payment: PaymentListItem) =>
  typeof payment.customer === "object" ? payment.customer.name : "";

/** Payment history with totals, status tabs, search, sort, pagination and a details dialog. */
export function PaymentsList({ scope }: { scope: PaymentScope }) {
  const config = SCOPE[scope];
  const { params, page, setParams } = useListParams(DEFAULTS);
  const [sortBy, sortOrder] = params.sort.split(":");
  const showCustomer = scope === "admin";

  const summary = useQuery({
    queryKey: [scope, "payments", "summary"],
    queryFn: () => api<PaymentSummary>(`${config.api}/summary`).then((res) => res.data),
  });

  const list = useQuery({
    queryKey: [scope, "payments", "list", { ...params, view: undefined }],
    queryFn: () =>
      api<PaymentListItem[]>(config.api, {
        query: {
          page,
          limit: 10,
          search: params.search,
          status: params.status === "all" ? undefined : params.status,
          sortBy,
          sortOrder,
        },
      }),
    placeholderData: keepPreviousData,
  });

  const payments = list.data?.data ?? [];
  const counts = summary.data?.counts;
  const filtered = params.search !== "" || params.status !== "all";
  const notCompleted = (counts?.FAILED ?? 0) + (counts?.CANCELLED ?? 0) + (counts?.EXPIRED ?? 0);
  const open = (id: string) => setParams({ view: id, page: params.page });

  return (
    <>
      <PageIntro title={config.title} description={config.description} />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label={scope === "admin" ? "Revenue collected" : "Total paid"}
          value={formatBDT(summary.data?.totalPaid)}
          icon={Wallet}
          loading={summary.isPending}
        />
        <StatCard
          label="Successful payments"
          value={formatNumber(counts?.PAID)}
          icon={CheckCircle2}
          accent="sky"
          loading={summary.isPending}
        />
        <StatCard
          label="Open checkouts"
          value={formatNumber(counts?.PENDING)}
          icon={Clock}
          accent="amber"
          hint="Started but not finished yet"
          loading={summary.isPending}
        />
        <StatCard
          label="Not completed"
          value={formatNumber(notCompleted)}
          icon={XCircle}
          accent="rose"
          hint="Failed, cancelled or expired; nothing charged"
          loading={summary.isPending}
        />
      </div>

      <StatusTabs
        value={params.status}
        onChange={(status) => setParams({ status })}
        counts={counts}
        statuses={TRANSACTION_STATUSES}
        meta={TRANSACTION_STATUS_META}
      />

      <div className="mt-4 overflow-hidden rounded-xl border bg-card">
        <ListToolbar>
          <SearchInput
            value={params.search}
            onChange={(search) => setParams({ search })}
            placeholder="Search by request number or transaction ID"
            className="sm:max-w-sm"
          />
          <FilterSelect
            label="Sort"
            value={params.sort}
            onChange={(sort) => setParams({ sort })}
            options={SORT_OPTIONS}
            className="sm:ml-auto"
          />
        </ListToolbar>

        {list.isError ? (
          <QueryError error={list.error} onRetry={() => list.refetch()} />
        ) : !list.isPending && payments.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title={filtered ? "No payments match your filters" : "No payments yet"}
            description={filtered ? "Try another status or search." : config.empty}
            action={
              filtered && (
                <Button variant="outline" onClick={() => setParams({ search: "", status: "all" })}>
                  Clear filters
                </Button>
              )
            }
          />
        ) : (
          <>
            {/* Phones: one card per payment */}
            <ul className="divide-y md:hidden">
              {list.isPending
                ? Array.from({ length: 4 }, (_, i) => (
                    <li key={i} className="space-y-2 p-4">
                      <Skeleton className="h-4 w-1/2" />
                      <Skeleton className="h-3 w-3/4" />
                    </li>
                  ))
                : payments.map((payment) => (
                    <li key={payment._id} className="flex items-center gap-3 p-4">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-semibold">
                            {payment.requestNo}
                          </span>
                          <TransactionStatusBadge status={payment.status} />
                        </div>
                        <p className="text-sm font-semibold tabular-nums">
                          {formatBDT(payment.amount)}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {showCustomer && `${customerName(payment)} · `}
                          {methodLabel(payment)} · {formatDateTime(paymentDate(payment))}
                        </p>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => open(payment._id)}>
                        View
                      </Button>
                    </li>
                  ))}
            </ul>

            {/* Wider screens: a table */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Request</TableHead>
                    {showCustomer && <TableHead>Customer</TableHead>}
                    <TableHead>Transaction ID</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="pr-4 text-right">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {list.isPending ? (
                    <TableSkeleton columns={showCustomer ? 8 : 7} />
                  ) : (
                    payments.map((payment) => (
                      <TableRow key={payment._id}>
                        <TableCell className="pl-4">
                          <Link
                            href={config.requestHref(payment.request)}
                            className="font-mono text-sm font-semibold hover:text-primary hover:underline"
                          >
                            {payment.requestNo}
                          </Link>
                        </TableCell>
                        {showCustomer && (
                          <TableCell className="max-w-40">
                            <p className="truncate font-medium">{customerName(payment)}</p>
                            {typeof payment.customer === "object" && (
                              <p className="truncate text-xs text-muted-foreground">
                                {payment.customer.email}
                              </p>
                            )}
                          </TableCell>
                        )}
                        <TableCell>
                          {payment.transactionId ? (
                            <span
                              title={payment.transactionId}
                              className="block max-w-32 truncate font-mono text-xs"
                            >
                              {payment.transactionId}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-medium tabular-nums">
                          {formatBDT(payment.amount)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">{methodLabel(payment)}</TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {formatDateTime(paymentDate(payment))}
                        </TableCell>
                        <TableCell>
                          <TransactionStatusBadge status={payment.status} />
                        </TableCell>
                        <TableCell className="pr-4 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => open(payment._id)}
                            aria-label={`View details of the payment for ${payment.requestNo}`}
                          >
                            <Eye />
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </>
        )}

        <PaginationBar
          meta={list.data?.meta}
          onPageChange={(next) => setParams({ page: String(next), view: "" })}
          label="payments"
        />
      </div>

      {params.view && /^[a-f\d]{24}$/i.test(params.view) && (
        <PaymentDetailsDialog
          paymentId={params.view}
          scope={scope}
          onOpenChange={(isOpen) => !isOpen && setParams({ view: "", page: params.page })}
        />
      )}
    </>
  );
}
