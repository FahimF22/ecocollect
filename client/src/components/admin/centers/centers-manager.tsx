"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Factory, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CenterFormDialog } from "@/components/admin/centers/center-form-dialog";
import { useCategoryOptions } from "@/components/admin/use-admin-options";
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
import { formatKg } from "@/lib/format";
import { useListParams } from "@/lib/hooks/use-list-params";
import type { AdminCenter } from "@/types/admin";

const DEFAULTS = { search: "", status: "all", category: "all" };

function AcceptedCategories({ center }: { center: AdminCenter }) {
  if (center.acceptedCategories.length === 0) {
    return <span className="text-sm text-muted-foreground">All categories</span>;
  }
  return (
    <div className="flex flex-wrap gap-1">
      {center.acceptedCategories.map((category) => (
        <span
          key={category._id}
          className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground"
        >
          {category.name}
        </span>
      ))}
    </div>
  );
}

export function CentersManager() {
  const queryClient = useQueryClient();
  const { params, page, setParams } = useListParams(DEFAULTS);
  const categories = useCategoryOptions();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCenter | null>(null);
  const [deleting, setDeleting] = useState<AdminCenter | null>(null);

  const list = useQuery({
    queryKey: ["admin", "centers", params],
    queryFn: () =>
      api<AdminCenter[]>("/admin/recycling-centers", {
        query: {
          page,
          limit: 10,
          search: params.search,
          status: params.status,
          category: params.category === "all" ? undefined : params.category,
          sortBy: "name",
          sortOrder: "asc",
        },
      }),
    placeholderData: keepPreviousData,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin", "centers"] });

  const toggle = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api(`/admin/recycling-centers/${id}/status`, { method: "PATCH", body: { isActive } }),
    onSuccess: (res) => toast.success(res.message),
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: refresh,
  });

  const remove = useMutation({
    mutationFn: (id: string) => api(`/admin/recycling-centers/${id}`, { method: "DELETE" }),
    onSuccess: (res) => {
      toast.success(res.message);
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const openForm = (center: AdminCenter | null) => {
    setEditing(center);
    setFormOpen(true);
  };

  const centers = list.data?.data ?? [];
  const filtered = params.search !== "" || params.status !== "all" || params.category !== "all";
  const categoryOptions = [
    { value: "all", label: "All categories" },
    ...(categories.data ?? []).map((category) => ({ value: category._id, label: category.name })),
  ];

  const statusSwitch = (center: AdminCenter) => (
    <Switch
      size="sm"
      checked={center.isActive}
      disabled={toggle.isPending && toggle.variables?.id === center._id}
      onCheckedChange={(isActive) => toggle.mutate({ id: center._id, isActive })}
      aria-label={`${center.isActive ? "Deactivate" : "Activate"} ${center.name}`}
    />
  );

  return (
    <>
      <PageIntro
        title="Recycling centers"
        description="Facilities where collected waste is processed. Centers with recorded recycling can only be deactivated."
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus />
            New center
          </Button>
        }
      />

      <div className="overflow-hidden rounded-xl border bg-card">
        <ListToolbar>
          <SearchInput
            value={params.search}
            onChange={(search) => setParams({ search })}
            placeholder="Search name, address or email"
          />
          <div className="grid grid-cols-2 gap-2 sm:ml-auto sm:flex">
            <FilterSelect
              label="Category"
              value={params.category}
              onChange={(category) => setParams({ category })}
              options={categoryOptions}
            />
            <FilterSelect
              label="Status"
              value={params.status}
              onChange={(status) => setParams({ status })}
              options={STATUS_FILTER_OPTIONS}
            />
          </div>
        </ListToolbar>

        {list.isError ? (
          <QueryError error={list.error} onRetry={() => list.refetch()} />
        ) : !list.isPending && centers.length === 0 ? (
          <EmptyState
            icon={Factory}
            title={filtered ? "No centers match your filters" : "No recycling centers yet"}
            description={
              filtered
                ? "Try a different search, category or status."
                : "Add the first partner facility."
            }
            action={
              filtered ? (
                <Button
                  variant="outline"
                  onClick={() => setParams({ search: "", status: "all", category: "all" })}
                >
                  Clear filters
                </Button>
              ) : (
                <Button onClick={() => openForm(null)}>
                  <Plus />
                  New center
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
                      <Skeleton className="h-20 w-full" />
                    </li>
                  ))
                : centers.map((center) => (
                    <li key={center._id} className="space-y-3 p-4">
                      <div>
                        <p className="font-medium">{center.name}</p>
                        <p className="text-sm text-muted-foreground">{center.address}</p>
                      </div>
                      <AcceptedCategories center={center} />
                      <p className="text-xs text-muted-foreground">
                        {formatKg(center.recycledKg)} recycled
                        {center.capacityKg
                          ? ` · capacity ${formatKg(center.capacityKg)}/month`
                          : ""}
                      </p>
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2.5">
                          {statusSwitch(center)}
                          <ActiveBadge active={center.isActive} />
                        </label>
                        <div className="flex gap-1">
                          <Button variant="outline" size="sm" onClick={() => openForm(center)}>
                            <Pencil />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setDeleting(center)}
                            aria-label={`Delete ${center.name}`}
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
                  <TableHead className="pl-4">Center</TableHead>
                  <TableHead>Accepts</TableHead>
                  <TableHead className="text-right">Capacity / month</TableHead>
                  <TableHead className="text-right">Recycled</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-4 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.isPending ? (
                  <TableSkeleton columns={6} />
                ) : (
                  centers.map((center) => (
                    <TableRow key={center._id}>
                      <TableCell className="pl-4">
                        <p className="font-medium">{center.name}</p>
                        <p className="flex max-w-80 items-center gap-1 truncate text-xs text-muted-foreground">
                          <MapPin className="size-3 shrink-0" />
                          {center.area ? `${center.area.name}, ${center.area.city} · ` : ""}
                          {center.address}
                        </p>
                      </TableCell>
                      <TableCell className="max-w-64 whitespace-normal">
                        <AcceptedCategories center={center} />
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {center.capacityKg ? formatKg(center.capacityKg) : "—"}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatKg(center.recycledKg)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          {statusSwitch(center)}
                          <ActiveBadge active={center.isActive} />
                        </div>
                      </TableCell>
                      <TableCell className="pr-4">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openForm(center)}
                            aria-label={`Edit ${center.name}`}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setDeleting(center)}
                            aria-label={`Delete ${center.name}`}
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
          label="centers"
        />
      </div>

      <CenterFormDialog open={formOpen} onOpenChange={setFormOpen} center={editing} />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description={
          deleting && deleting.processedItems > 0
            ? "Recycling has been recorded at this center, so it can't be deleted. Deactivate it instead."
            : "This permanently removes the recycling center. This can't be undone."
        }
        confirmLabel="Delete center"
        destructive
        onConfirm={() => remove.mutateAsync(deleting!._id)}
      />
    </>
  );
}
