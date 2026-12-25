"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowRight, PackageCheck, Recycle } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageIntro } from "@/components/dashboard/page-intro";
import { PaginationBar } from "@/components/dashboard/pagination-bar";
import { QueryError } from "@/components/dashboard/query-error";
import { RequestsTable } from "@/components/requests/requests-table";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/api";
import { formatDate, formatKg } from "@/lib/format";
import { useListParams } from "@/lib/hooks/use-list-params";
import type { PickupRequest, StatusCounts } from "@/types/admin";
import { RecyclingCard } from "./recycling-card";

const DEFAULTS = { view: "pending" };

/** Paid pickups waiting for recycling records, and the completed history. */
export function RecyclingManager() {
  const { params, page, setParams } = useListParams(DEFAULTS);
  const pending = params.view === "pending";

  const counts = useQuery({
    queryKey: ["operator", "requests", "counts"],
    queryFn: () => api<StatusCounts>("/operator/requests/status-counts").then((res) => res.data),
  });

  const list = useQuery({
    queryKey: ["operator", "requests", "recycling", params.view, page],
    queryFn: () =>
      api<PickupRequest[]>("/operator/requests", {
        query: {
          page,
          limit: pending ? 5 : 10,
          status: pending ? "PAID" : "COMPLETED",
          sortBy: "createdAt",
          sortOrder: pending ? "asc" : "desc",
        },
      }),
    placeholderData: keepPreviousData,
  });

  const requests = list.data?.data ?? [];

  return (
    <>
      <PageIntro
        title="Recycling"
        description="After a customer pays, record how much of each category was recycled. When every category is processed, mark the request as completed."
      />

      <Tabs value={params.view} onValueChange={(view) => setParams({ view })} className="mb-4">
        <TabsList>
          <TabsTrigger value="pending">
            To process
            <span className="ml-1.5 rounded-full bg-muted px-1.5 text-xs tabular-nums">
              {counts.data?.PAID ?? 0}
            </span>
          </TabsTrigger>
          <TabsTrigger value="completed">
            Completed
            <span className="ml-1.5 rounded-full bg-muted px-1.5 text-xs tabular-nums">
              {counts.data?.COMPLETED ?? 0}
            </span>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {list.isError ? (
        <div className="rounded-xl border bg-card">
          <QueryError error={list.error} onRetry={() => list.refetch()} />
        </div>
      ) : pending ? (
        <div className="space-y-4">
          {list.isPending ? (
            <Skeleton className="h-48 w-full rounded-xl" />
          ) : requests.length === 0 ? (
            <div className="rounded-xl border bg-card">
              <EmptyState
                icon={Recycle}
                title="Nothing to process"
                description="Paid pickups appear here, ready for you to record their recycling."
              />
            </div>
          ) : (
            requests.map((request) => (
              <section key={request._id} className="rounded-xl border bg-card">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
                  <div>
                    <p className="font-mono font-semibold">{request.requestNo}</p>
                    <p className="text-sm text-muted-foreground">
                      {request.customerSnapshot.name} · {request.pickup.areaName} ·{" "}
                      {formatKg(request.totalActualWeight)} collected
                      {request.paidAt && ` · paid ${formatDate(request.paidAt)}`}
                    </p>
                  </div>
                  <Link
                    href={`/operator/requests/${request._id}`}
                    className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                  >
                    Details
                    <ArrowRight className="size-4" />
                  </Link>
                </div>
                <div className="p-5">
                  <RecyclingCard request={request} compact />
                </div>
              </section>
            ))
          )}
          {requests.length > 0 && (
            <div className="overflow-hidden rounded-xl border bg-card">
              <PaginationBar
                meta={list.data?.meta}
                onPageChange={(next) => setParams({ page: String(next) })}
                label="paid pickups"
              />
            </div>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          {!list.isPending && requests.length === 0 ? (
            <EmptyState
              icon={PackageCheck}
              title="No completed pickups yet"
              description="Requests move here once you mark them as completed."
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
            label="pickups"
          />
        </div>
      )}
    </>
  );
}
