"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AreaFormDialog } from "@/components/admin/areas/area-form-dialog";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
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
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api, errorMessage } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { useListParams } from "@/lib/hooks/use-list-params";
import type { AdminArea } from "@/types/admin";

const SORT_OPTIONS = [
  { value: "city:asc", label: "City A–Z" },
  { value: "name:asc", label: "Area A–Z" },
  { value: "createdAt:desc", label: "Newest first" },
];

const DEFAULTS = { search: "", status: "all", city: "all", sort: "city:asc" };

export function AreasManager() {
  const queryClient = useQueryClient();
  const { params, page, setParams } = useListParams(DEFAULTS);
  const [sortBy, sortOrder] = params.sort.split(":");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminArea | null>(null);
  const [deleting, setDeleting] = useState<AdminArea | null>(null);

  const cities = useQuery({
    queryKey: ["admin", "areas", "cities"],
    queryFn: () => api<string[]>("/admin/areas/cities").then((res) => res.data),
  });

  const list = useQuery({
    queryKey: ["admin", "areas", "list", params],
    queryFn: () =>
      api<AdminArea[]>("/admin/areas", {
        query: {
          page,
          limit: 10,
          search: params.search,
          status: params.status,
          city: params.city === "all" ? undefined : params.city,
          sortBy,
          sortOrder,
        },
      }),
    placeholderData: keepPreviousData,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin", "areas"] });

  const toggle = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api(`/admin/areas/${id}/status`, { method: "PATCH", body: { isActive } }),
    onSuccess: (res) => toast.success(res.message),
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: refresh,
  });

  const remove = useMutation({
    mutationFn: (id: string) => api(`/admin/areas/${id}`, { method: "DELETE" }),
    onSuccess: (res) => {
      toast.success(res.message);
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const openForm = (area: AdminArea | null) => {
    setEditing(area);
    setFormOpen(true);
  };

  const areas = list.data?.data ?? [];
  const filtered = params.search !== "" || params.status !== "all" || params.city !== "all";
  const cityOptions = [
    { value: "all", label: "All cities" },
    ...(cities.data ?? []).map((city) => ({ value: city, label: city })),
  ];

  const statusSwitch = (area: AdminArea) => (
    <Switch
      size="sm"
      checked={area.isActive}
      disabled={toggle.isPending && toggle.variables?.id === area._id}
      onCheckedChange={(isActive) => toggle.mutate({ id: area._id, isActive })}
      aria-label={`${area.isActive ? "Deactivate" : "Activate"} ${area.name}`}
    />
  );

  return (
    <>
      <PageIntro
        title="Service areas"
        description="Areas customers can choose for pickups. Areas linked to requests or operators can only be deactivated."
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus />
            New area
          </Button>
        }
      />

      <div className="overflow-hidden rounded-xl border bg-card">
        <ListToolbar>
          <SearchInput
            value={params.search}
            onChange={(search) => setParams({ search })}
            placeholder="Search area or city"
          />
          <div className="grid grid-cols-2 gap-2 sm:ml-auto sm:flex">
            <FilterSelect
              label="City"
              value={params.city}
              onChange={(city) => setParams({ city })}
              options={cityOptions}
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
        ) : !list.isPending && areas.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title={filtered ? "No areas match your filters" : "No service areas yet"}
            description={
              filtered ? "Try a different search, city or status." : "Add the first area you serve."
            }
            action={
              filtered ? (
                <Button
                  variant="outline"
                  onClick={() => setParams({ search: "", status: "all", city: "all" })}
                >
                  Clear filters
                </Button>
              ) : (
                <Button onClick={() => openForm(null)}>
                  <Plus />
                  New area
                </Button>
              )
            }
          />
        ) : (
          <>
            <ul className="divide-y md:hidden">
              {list.isPending
                ? Array.from({ length: 4 }, (_, i) => (
                    <li key={i} className="p-4">
                      <Skeleton className="h-14 w-full" />
                    </li>
                  ))
                : areas.map((area) => (
                    <li key={area._id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-medium">{area.name}</p>
                          <p className="text-sm text-muted-foreground">{area.city}</p>
                        </div>
                        <p className="text-right text-xs text-muted-foreground">
                          {formatNumber(area.operatorCount)} operators
                          <br />
                          {formatNumber(area.requestCount)} requests
                        </p>
                      </div>
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2.5">
                          {statusSwitch(area)}
                          <ActiveBadge active={area.isActive} />
                        </label>
                        <div className="flex gap-1">
                          <Button variant="outline" size="sm" onClick={() => openForm(area)}>
                            <Pencil />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setDeleting(area)}
                            aria-label={`Delete ${area.name}`}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </div>
                    </li>
                  ))}
            </ul>

            <Table className="hidden md:table">
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead className="pl-4">Area</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead className="text-right">Operators</TableHead>
                  <TableHead className="text-right">Requests</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-4 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.isPending ? (
                  <TableSkeleton columns={6} />
                ) : (
                  areas.map((area) => (
                    <TableRow key={area._id}>
                      <TableCell className="pl-4">
                        <p className="font-medium">{area.name}</p>
                        {area.description && (
                          <p className="max-w-80 truncate text-xs text-muted-foreground">
                            {area.description}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>{area.city}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatNumber(area.operatorCount)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatNumber(area.requestCount)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          {statusSwitch(area)}
                          <ActiveBadge active={area.isActive} />
                        </div>
                      </TableCell>
                      <TableCell className="pr-4">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openForm(area)}
                            aria-label={`Edit ${area.name}`}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setDeleting(area)}
                            aria-label={`Delete ${area.name}`}
                          >
                            <Trash2 />
                          </Button>
                        </div>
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
          label="areas"
        />
      </div>

      <AreaFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        area={editing}
        cities={cities.data ?? []}
      />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description={
          deleting && (deleting.requestCount > 0 || deleting.operatorCount > 0)
            ? "This area is linked to requests or operators, so it can't be deleted. Deactivate it instead."
            : "This permanently removes the service area. This can't be undone."
        }
        confirmLabel="Delete area"
        destructive
        onConfirm={() => remove.mutateAsync(deleting!._id)}
      />
    </>
  );
}
