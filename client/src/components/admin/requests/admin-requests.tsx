"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ClipboardList } from "lucide-react";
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
import type { Area } from "@/types";
import type { AssignableOperator, PickupRequest, StatusCounts } from "@/types/admin";

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "createdAt:asc", label: "Oldest first" },
  { value: "preferredDate:asc", label: "Pickup date (soonest)" },
  { value: "estimatedFee:desc", label: "Highest estimate" },
  { value: "finalFee:desc", label: "Highest final fee" },
];

const PAYMENT_OPTIONS = [
  { value: "all", label: "All payments" },
  ...PAYMENT_STATUSES.map((status) => ({
    value: status,
    label: PAYMENT_STATUS_META[status].label,
  })),
];

const DEFAULTS = {
  search: "",
  status: "all",
  payment: "all",
  area: "all",
  operator: "all",
  sort: "createdAt:desc",
};

export function AdminRequests() {
  const { params, page, setParams } = useListParams(DEFAULTS);
  const [sortBy, sortOrder] = params.sort.split(":");

  const counts = useQuery({
    queryKey: ["admin", "requests", "counts"],
    queryFn: () => api<StatusCounts>("/admin/requests/status-counts").then((res) => res.data),
  });

  const areas = useQuery({
    queryKey: ["areas", "active"],
    queryFn: () => api<Area[]>("/areas", { auth: false }).then((res) => res.data),
    staleTime: 60_000,
  });

  const operators = useQuery({
    queryKey: ["admin", "operators", "assignable"],
    queryFn: () => api<AssignableOperator[]>("/admin/operators/assignable").then((res) => res.data),
    staleTime: 60_000,
  });

  const list = useQuery({
    queryKey: ["admin", "requests", "list", params],
    queryFn: () =>
      api<PickupRequest[]>("/admin/requests", {
        query: {
          page,
          limit: 10,
          search: params.search,
          status: params.status === "all" ? undefined : params.status,
          paymentStatus: params.payment === "all" ? undefined : params.payment,
          area: params.area === "all" ? undefined : params.area,
          operator: params.operator === "all" ? undefined : params.operator,
          sortBy,
          sortOrder,
        },
      }),
    placeholderData: keepPreviousData,
  });

  const requests = list.data?.data ?? [];
  const filtered =
    params.search !== "" ||
    params.status !== "all" ||
    params.payment !== "all" ||
    params.area !== "all" ||
    params.operator !== "all";

  return (
    <>
      <PageIntro
        title="Pickup requests"
        description="Review new requests, assign operators and follow every pickup to completion."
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
            placeholder="Request no, customer, phone or address"
            className="sm:max-w-sm"
          />
          <div className="grid grid-cols-2 gap-2 sm:ml-auto sm:flex sm:flex-wrap">
            <FilterSelect
              label="Payment"
              value={params.payment}
              onChange={(payment) => setParams({ payment })}
              options={PAYMENT_OPTIONS}
            />
            <FilterSelect
              label="Area"
              value={params.area}
              onChange={(area) => setParams({ area })}
              options={[
                { value: "all", label: "All areas" },
                ...(areas.data ?? []).map((area) => ({ value: area._id, label: area.name })),
              ]}
            />
            <FilterSelect
              label="Operator"
              value={params.operator}
              onChange={(operator) => setParams({ operator })}
              options={[
                { value: "all", label: "All operators" },
                ...(operators.data ?? []).map((operator) => ({
                  value: operator._id,
                  label: operator.name,
                })),
              ]}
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
            title={filtered ? "No requests match your filters" : "No pickup requests yet"}
            description={
              filtered
                ? "Try another status, search or filter."
                : "New requests from customers will appear here."
            }
            action={
              filtered && (
                <Button
                  variant="outline"
                  onClick={() =>
                    setParams({
                      search: "",
                      status: "all",
                      payment: "all",
                      area: "all",
                      operator: "all",
                    })
                  }
                >
                  Clear filters
                </Button>
              )
            }
          />
        ) : (
          <RequestsTable
            requests={requests}
            loading={list.isPending}
            hrefFor={(id) => `/admin/requests/${id}`}
            showCustomer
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
