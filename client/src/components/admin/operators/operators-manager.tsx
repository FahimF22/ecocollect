"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronRight, Plus, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CreateOperatorDialog } from "@/components/admin/operators/create-operator-dialog";
import { EmptyState } from "@/components/dashboard/empty-state";
import {
  FilterSelect,
  ListToolbar,
  SearchInput,
  STATUS_FILTER_OPTIONS,
} from "@/components/dashboard/list-controls";
import { PageIntro } from "@/components/dashboard/page-intro";
import { PaginationBar } from "@/components/dashboard/pagination-bar";
import { QueryError } from "@/components/dashboard/query-error";
import { ActiveBadge } from "@/components/dashboard/status-badge";
import { TableSkeleton } from "@/components/dashboard/table-skeleton";
import { UserAvatar } from "@/components/site/user-menu";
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
import { formatKg, formatNumber } from "@/lib/format";
import { useListParams } from "@/lib/hooks/use-list-params";
import type { AdminOperator } from "@/types/admin";
import type { Area } from "@/types";

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "name:asc", label: "Name A–Z" },
];

const DEFAULTS = { search: "", status: "all", area: "all", sort: "createdAt:desc" };

export function OperatorsManager() {
  const router = useRouter();
  const { params, page, setParams } = useListParams(DEFAULTS);
  const [sortBy, sortOrder] = params.sort.split(":");
  const [createOpen, setCreateOpen] = useState(false);
  const [createKey, setCreateKey] = useState(0);
  const openCreate = () => {
    setCreateKey((key) => key + 1);
    setCreateOpen(true);
  };

  const areas = useQuery({
    queryKey: ["areas", "active"],
    queryFn: () => api<Area[]>("/areas", { auth: false }).then((res) => res.data),
    staleTime: 60_000,
  });

  const list = useQuery({
    queryKey: ["admin", "operators", params],
    queryFn: () =>
      api<AdminOperator[]>("/admin/operators", {
        query: {
          page,
          limit: 10,
          search: params.search,
          status: params.status,
          area: params.area === "all" ? undefined : params.area,
          sortBy,
          sortOrder,
        },
      }),
    placeholderData: keepPreviousData,
  });

  const operators = list.data?.data ?? [];
  const filtered = params.search !== "" || params.status !== "all" || params.area !== "all";
  const areaOptions = [
    { value: "all", label: "All areas" },
    ...(areas.data ?? []).map((area) => ({ value: area._id, label: area.name })),
  ];

  return (
    <>
      <PageIntro
        title="Operators"
        description="Collection staff who confirm schedules, weigh waste and record recycling."
        actions={
          <Button onClick={openCreate}>
            <Plus />
            New operator
          </Button>
        }
      />

      <div className="overflow-hidden rounded-xl border bg-card">
        <ListToolbar>
          <SearchInput
            value={params.search}
            onChange={(search) => setParams({ search })}
            placeholder="Search name, email or phone"
          />
          <div className="grid grid-cols-2 gap-2 sm:ml-auto sm:flex">
            <FilterSelect
              label="Area"
              value={params.area}
              onChange={(area) => setParams({ area })}
              options={areaOptions}
            />
            <FilterSelect
              label="Status"
              value={params.status}
              onChange={(status) => setParams({ status })}
              options={STATUS_FILTER_OPTIONS}
            />
            <FilterSelect
              label="Sort"
              value={params.sort}
              onChange={(sort) => setParams({ sort })}
              options={SORT_OPTIONS}
              className="col-span-2 sm:col-span-1"
            />
          </div>
        </ListToolbar>

        {list.isError ? (
          <QueryError error={list.error} onRetry={() => list.refetch()} />
        ) : !list.isPending && operators.length === 0 ? (
          <EmptyState
            icon={Users}
            title={filtered ? "No operators match your filters" : "No operators yet"}
            description={
              filtered
                ? "Try a different search, area or status."
                : "Create an operator account to start assigning pickups."
            }
            action={
              filtered ? (
                <Button
                  variant="outline"
                  onClick={() => setParams({ search: "", status: "all", area: "all" })}
                >
                  Clear filters
                </Button>
              ) : (
                <Button onClick={openCreate}>
                  <Plus />
                  New operator
                </Button>
              )
            }
          />
        ) : (
          <>
            <ul className="divide-y md:hidden">
              {list.isPending
                ? Array.from({ length: 3 }, (_, i) => (
                    <li key={i} className="p-4">
                      <Skeleton className="h-14 w-full" />
                    </li>
                  ))
                : operators.map((operator) => (
                    <li key={operator._id}>
                      <Link
                        href={`/admin/operators/${operator._id}`}
                        className="flex items-center gap-3 p-4 hover:bg-muted/50"
                      >
                        <UserAvatar user={operator} className="size-10" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate font-medium">{operator.name}</p>
                            <ActiveBadge active={operator.isActive} />
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {operator.area?.name ?? "No area"} · {operator.stats.inProgress} open ·{" "}
                            {operator.stats.completed} completed
                          </p>
                        </div>
                        <ChevronRight className="size-4 text-muted-foreground" />
                      </Link>
                    </li>
                  ))}
            </ul>

            <Table className="hidden md:table">
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead className="pl-4">Operator</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Area</TableHead>
                  <TableHead className="text-right">Assigned</TableHead>
                  <TableHead className="text-right">In progress</TableHead>
                  <TableHead className="text-right">Completed</TableHead>
                  <TableHead className="text-right">Collected</TableHead>
                  <TableHead className="pr-4">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.isPending ? (
                  <TableSkeleton columns={8} />
                ) : (
                  operators.map((operator) => (
                    <TableRow
                      key={operator._id}
                      className="cursor-pointer"
                      onClick={() => router.push(`/admin/operators/${operator._id}`)}
                    >
                      <TableCell className="pl-4">
                        <div className="flex items-center gap-3">
                          <UserAvatar user={operator} className="size-9" />
                          <div className="min-w-0">
                            <Link
                              href={`/admin/operators/${operator._id}`}
                              onClick={(event) => event.stopPropagation()}
                              className="font-medium hover:text-primary hover:underline"
                            >
                              {operator.name}
                            </Link>
                            <p className="text-xs text-muted-foreground">{operator.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="tabular-nums">{operator.phone ?? "—"}</TableCell>
                      <TableCell>
                        {operator.area ? (
                          operator.area.name
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatNumber(operator.stats.totalAssigned)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatNumber(operator.stats.inProgress)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatNumber(operator.stats.completed)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatKg(operator.stats.collectedKg)}
                      </TableCell>
                      <TableCell className="pr-4">
                        <ActiveBadge active={operator.isActive} />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </>
        )}

        <PaginationBar
          meta={list.data?.meta}
          onPageChange={(next) => setParams({ page: String(next) })}
          label="operators"
        />
      </div>

      <CreateOperatorDialog key={createKey} open={createOpen} onOpenChange={setCreateOpen} />
    </>
  );
}
