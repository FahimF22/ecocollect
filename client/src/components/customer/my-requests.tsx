"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ClipboardList, PackagePlus } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/dashboard/empty-state";
import { FilterSelect, ListToolbar, SearchInput } from "@/components/dashboard/list-controls";
import { PageIntro } from "@/components/dashboard/page-intro";
import { PaginationBar } from "@/components/dashboard/pagination-bar";
import { QueryError } from "@/components/dashboard/query-error";
import { RequestsTable } from "@/components/requests/requests-table";
import { StatusTabs } from "@/components/requests/status-tabs";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useListParams } from "@/lib/hooks/use-list-params";
import { PAYMENT_STATUSES, PAYMENT_STATUS_META, REQUEST_STATUSES } from "@/lib/status";
import type { PickupRequest, StatusCounts } from "@/types/admin";

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "createdAt:asc", label: "Oldest first" },
  { value: "preferredDate:asc", label: "Pickup date (soonest)" },
  { value: "preferredDate:desc", label: "Pickup date (latest)" },
];

const PAYMENT_OPTIONS = [
  { value: "all", label: "All payments" },
  ...PAYMENT_STATUSES.map((status) => ({
    value: status,
    label: PAYMENT_STATUS_META[status].label,
  })),
];

const DEFAULTS = { search: "", status: "all", payment: "all", sort: "createdAt:desc" };

const requestButton = (
  <Button asChild>
    <Link href="/dashboard/request-pickup">
      <PackagePlus />
      Request pickup
    </Link>
  </Button>
);

/** The customer's own requests: status tabs, search, filters and pagination. */
export function MyRequests() {
  const { params, page, setParams } = useListParams(DEFAULTS);
  const [sortBy, sortOrder] = params.sort.split(":");

  const counts = useQuery({
    queryKey: ["customer", "requests", "counts"],
    queryFn: () => api<StatusCounts>("/requests/status-counts").then((res) => res.data),
  });

  const list = useQuery({
    queryKey: ["customer", "requests", "list", params],
    queryFn: () =>
      api<PickupRequest[]>("/requests", {
        query: {
          page,
          limit: 10,
          search: params.search,
          status: params.status === "all" ? undefined : params.status,
          paymentStatus: params.payment === "all" ? undefined : params.payment,
          sortBy,
          sortOrder,
        },
      }),
    placeholderData: keepPreviousData,
  });

  const requests = list.data?.data ?? [];
  const filtered = params.search !== "" || params.status !== "all" || params.payment !== "all";

  return (
    <>
      <PageIntro
        title="My requests"
        description="Every pickup you have requested, with its status and payment."
        actions={requestButton}
      />

      <StatusTabs
        value={params.status}
        onChange={(status) => setParams({ status })}
        counts={counts.data}
        statuses={REQUEST_STATUSES}
      />

      <div className="mt-4 overflow-hidden rounded-xl border bg-card">
        <ListToolbar>
          <SearchInput
            value={params.search}
            onChange={(search) => setParams({ search })}
            placeholder="Search by request number, e.g. EC-261225"
            className="sm:max-w-sm"
          />
          <div className="grid grid-cols-2 gap-2 sm:ml-auto sm:flex">
            <FilterSelect
              label="Payment"
              value={params.payment}
              onChange={(payment) => setParams({ payment })}
              options={PAYMENT_OPTIONS}
            />
            <FilterSelect
              label="Sort"
              value={params.sort}
              onChange={(sort) => setParams({ sort })}
              options={SORT_OPTIONS}
            />
          </div>
        </ListToolbar>

        {list.isError ? (
          <QueryError error={list.error} onRetry={() => list.refetch()} />
        ) : !list.isPending && requests.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title={filtered ? "No requests match your filters" : "You have no requests yet"}
            description={
              filtered
                ? "Try another status, search or payment filter."
                : "Request your first pickup and follow it here, step by step."
            }
            action={
              filtered ? (
                <Button
                  variant="outline"
                  onClick={() => setParams({ search: "", status: "all", payment: "all" })}
                >
                  Clear filters
                </Button>
              ) : (
                requestButton
              )
            }
          />
        ) : (
          <RequestsTable
            requests={requests}
            loading={list.isPending}
            hrefFor={(id) => `/dashboard/requests/${id}`}
            showOperator
          />
        )}

        <PaginationBar
          meta={list.data?.meta}
          onPageChange={(next) => setParams({ page: String(next) })}
          label="requests"
        />
      </div>
    </>
  );
}
