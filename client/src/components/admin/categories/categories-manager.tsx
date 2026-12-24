"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { toast } from "sonner";
import { CategoryFormDialog } from "@/components/admin/categories/category-form-dialog";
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
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { api, errorMessage } from "@/lib/api";
import { formatBDT, formatDate, formatNumber } from "@/lib/format";
import { useListParams } from "@/lib/hooks/use-list-params";
import type { AdminCategory } from "@/types/admin";

const SORT_OPTIONS = [
  { value: "name:asc", label: "Name A–Z" },
  { value: "name:desc", label: "Name Z–A" },
  { value: "pricePerKg:desc", label: "Highest price" },
  { value: "pricePerKg:asc", label: "Lowest price" },
  { value: "createdAt:desc", label: "Newest first" },
];

const DEFAULTS = { search: "", status: "all", sort: "name:asc" };

export function CategoriesManager() {
  const queryClient = useQueryClient();
  const { params, page, setParams } = useListParams(DEFAULTS);
  const [sortBy, sortOrder] = params.sort.split(":");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);

  const list = useQuery({
    queryKey: ["admin", "categories", params],
    queryFn: () =>
      api<AdminCategory[]>("/admin/categories", {
        query: { page, limit: 10, search: params.search, status: params.status, sortBy, sortOrder },
      }),
    placeholderData: keepPreviousData,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });

  const toggle = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api(`/admin/categories/${id}/status`, { method: "PATCH", body: { isActive } }),
    onSuccess: (res) => toast.success(res.message),
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: refresh,
  });

  const remove = useMutation({
    mutationFn: (id: string) => api(`/admin/categories/${id}`, { method: "DELETE" }),
    onSuccess: (res) => {
      toast.success(res.message);
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const openForm = (category: AdminCategory | null) => {
    setEditing(category);
    setFormOpen(true);
  };

  const categories = list.data?.data ?? [];
  const filtered = params.search !== "" || params.status !== "all";

  return (
    <>
      <PageIntro
        title="Waste categories"
        description="Manage what customers can request. Categories used by requests can be deactivated but not deleted."
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus />
            New category
          </Button>
        }
      />

      <div className="overflow-hidden rounded-xl border bg-card">
        <ListToolbar>
          <SearchInput
            value={params.search}
            onChange={(search) => setParams({ search })}
            placeholder="Search name, description or examples"
          />
          <div className="flex gap-2 sm:ml-auto">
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
            />
          </div>
        </ListToolbar>

        {list.isError ? (
          <QueryError error={list.error} onRetry={() => list.refetch()} />
        ) : !list.isPending && categories.length === 0 ? (
          <EmptyState
            icon={Tags}
            title={filtered ? "No categories match your filters" : "No categories yet"}
            description={
              filtered ? "Try a different search or status." : "Create the first waste category."
            }
            action={
              filtered ? (
                <Button variant="outline" onClick={() => setParams({ search: "", status: "all" })}>
                  Clear filters
                </Button>
              ) : (
                <Button onClick={() => openForm(null)}>
                  <Plus />
                  New category
                </Button>
              )
            }
          />
        ) : (
          <>
            {/* Phones: stacked cards instead of a wide table */}
            <ul className="divide-y md:hidden">
              {list.isPending
                ? Array.from({ length: 4 }, (_, i) => (
                    <li key={i} className="flex gap-3 p-4">
                      <Skeleton className="size-14 rounded-lg" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-3 w-3/4" />
                      </div>
                    </li>
                  ))
                : categories.map((category) => (
                    <li key={category._id} className="space-y-3 p-4">
                      <div className="flex gap-3">
                        <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                          <Image
                            src={category.image}
                            alt=""
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-medium">{category.name}</p>
                            <span className="font-semibold tabular-nums">
                              {formatBDT(category.pricePerKg)}
                              <span className="text-xs font-normal text-muted-foreground">/kg</span>
                            </span>
                          </div>
                          <p className="line-clamp-2 text-xs text-muted-foreground">
                            {category.description}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {formatNumber(category.requestCount)} requests · updated{" "}
                            {formatDate(category.updatedAt)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2.5">
                          <Switch
                            size="sm"
                            checked={category.isActive}
                            disabled={toggle.isPending && toggle.variables?.id === category._id}
                            onCheckedChange={(isActive) =>
                              toggle.mutate({ id: category._id, isActive })
                            }
                            aria-label={`${category.isActive ? "Deactivate" : "Activate"} ${category.name}`}
                          />
                          <ActiveBadge active={category.isActive} />
                        </label>
                        <div className="flex gap-1">
                          <Button variant="outline" size="sm" onClick={() => openForm(category)}>
                            <Pencil />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setDeleting(category)}
                            aria-label={`Delete ${category.name}`}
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
                  <TableHead className="pl-4">Category</TableHead>
                  <TableHead>Price / kg</TableHead>
                  <TableHead>Examples</TableHead>
                  <TableHead className="text-right">Requests</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="pr-4 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.isPending ? (
                  <TableSkeleton columns={7} />
                ) : (
                  categories.map((category) => (
                    <TableRow key={category._id}>
                      <TableCell className="pl-4">
                        <div className="flex min-w-56 items-center gap-3">
                          <div className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-muted">
                            <Image
                              src={category.image}
                              alt=""
                              fill
                              sizes="44px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium">{category.name}</p>
                            <p className="max-w-72 truncate text-xs text-muted-foreground">
                              {category.description}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium tabular-nums">
                        {formatBDT(category.pricePerKg)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {category.acceptedExamples.length > 0
                          ? `${category.acceptedExamples.length} listed`
                          : "—"}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatNumber(category.requestCount)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Switch
                            size="sm"
                            checked={category.isActive}
                            disabled={toggle.isPending && toggle.variables?.id === category._id}
                            onCheckedChange={(isActive) =>
                              toggle.mutate({ id: category._id, isActive })
                            }
                            aria-label={`${category.isActive ? "Deactivate" : "Activate"} ${category.name}`}
                          />
                          <ActiveBadge active={category.isActive} />
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDate(category.updatedAt)}
                      </TableCell>
                      <TableCell className="pr-4">
                        <div className="flex justify-end gap-1">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => openForm(category)}
                                aria-label={`Edit ${category.name}`}
                              >
                                <Pencil />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Edit</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => setDeleting(category)}
                                aria-label={`Delete ${category.name}`}
                              >
                                <Trash2 />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              {category.requestCount > 0
                                ? "Used by requests: deactivate instead"
                                : "Delete"}
                            </TooltipContent>
                          </Tooltip>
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
          label="categories"
        />
      </div>

      <CategoryFormDialog open={formOpen} onOpenChange={setFormOpen} category={editing} />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description={
          deleting && deleting.requestCount > 0
            ? `This category is used by ${deleting.requestCount} request(s), so it can't be deleted. Deactivate it instead to hide it from customers.`
            : "This permanently removes the category and its image. This can't be undone."
        }
        confirmLabel="Delete category"
        destructive
        onConfirm={() => remove.mutateAsync(deleting!._id)}
      />
    </>
  );
}
