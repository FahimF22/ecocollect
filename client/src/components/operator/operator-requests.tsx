"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Truck } from "lucide-react";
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
import { REQUEST_STATUSES } from "@/lib/status";
import type { PickupRequest, StatusCounts } from "@/types/admin";

/** Operators never see brand-new requests; those wait for an admin. */
const OPERATOR_STATUSES = REQUEST_STATUSES.filter((status) => status !== "REQUESTED");

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "scheduledDate:asc", label: "Scheduled date (soonest)" },
  { value: "preferredDate:asc", label: "Preferred date (soonest)" },
  { value: "createdAt:asc", label: "Oldest first" },
];

const DEFAULTS = { search: "", status: "all", sort: "createdAt:desc" };

/** Requests assigned to the signed-in operator. */
export function OperatorRequests() {
  const { params, page, setParams } = useListParams(DEFAULTS);
  const [sortBy, sortOrder] = params.sort.split(":");

  const counts = useQuery({
    queryKey: ["operator", "requests", "counts"],
    queryFn: () => api<StatusCounts>("/operator/requests/status-counts").then((res) => res.data),
  });

  const list = useQuery({
    queryKey: ["operator", "requests", "list", params],
    queryFn: () =>
      api<PickupRequest[]>("/operator/requests", {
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

  const requests = list.data?.data ?? [];
  const filtered = params.search !== "" || params.status !== "all";

  return (
    <>
      <PageIntro
        title="Assigned requests"
        description="Pickups an admin has given you. Confirm the schedule, collect, and record recycling."
      />

      <StatusTabs
        value={params.status}
        onChange={(status) => setParams({ status })}
        counts={counts.data}
        statuses={OPERATOR_STATUSES}
      />

      <div className="mt-4 overflow-hidden rounded-xl border bg-card">
        <ListToolbar>
          <SearchInput
            value={params.search}
            onChange={(search) => setParams({ search })}
            placeholder="Request no, customer, phone or address"
            className="sm:max-w-sm"
          />
          <div className="sm:ml-auto">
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
            icon={Truck}
            title={filtered ? "No requests match your filters" : "No pickups assigned yet"}
            description={
              filtered
                ? "Try another status or search."
                : "When an admin assigns a pickup to you, it appears here and you get a notification."
            }
            action={
              filtered && (
                <Button variant="outline" onClick={() => setParams({ search: "", status: "all" })}>
                  Clear filters
                </Button>
              )
            }
          />
        ) : (
          <RequestsTable
            requests={requests}
            loading={list.isPending}
            hrefFor={(id) => `/operator/requests/${id}`}
            showCustomer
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
