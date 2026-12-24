"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  KeyRound,
  Mail,
  MapPin,
  MoreHorizontal,
  Pencil,
  Phone,
  Power,
  Scale,
  Trash2,
  Truck,
  UserX,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { EditOperatorDialog } from "@/components/admin/operators/edit-operator-dialog";
import { ResetPasswordDialog } from "@/components/admin/operators/reset-password-dialog";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PaginationBar } from "@/components/dashboard/pagination-bar";
import { QueryError } from "@/components/dashboard/query-error";
import { StatCard } from "@/components/dashboard/stat-card";
import { ActiveBadge } from "@/components/dashboard/status-badge";
import { RequestsTable } from "@/components/requests/requests-table";
import { UserAvatar } from "@/components/site/user-menu";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, api, errorMessage } from "@/lib/api";
import { formatDate, formatKg, formatNumber } from "@/lib/format";
import { REQUEST_STATUSES, REQUEST_STATUS_META, TONE_BAR } from "@/lib/status";
import { cn } from "@/lib/utils";
import type { AdminOperator, PickupRequest } from "@/types/admin";

function InfoRow({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Mail;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <div className="truncate text-sm font-medium">{children}</div>
      </div>
    </div>
  );
}

export function OperatorDetails() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [editOpen, setEditOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const detail = useQuery({
    queryKey: ["admin", "operators", "detail", id],
    queryFn: () => api<AdminOperator>(`/admin/operators/${id}`).then((res) => res.data),
  });

  const requests = useQuery({
    queryKey: ["admin", "requests", "by-operator", id, page],
    queryFn: () =>
      api<PickupRequest[]>("/admin/requests", { query: { operator: id, page, limit: 8 } }),
    placeholderData: keepPreviousData,
  });

  const setStatus = useMutation({
    mutationFn: (isActive: boolean) =>
      api(`/admin/operators/${id}/status`, { method: "PATCH", body: { isActive } }),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["admin", "operators"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: () => api(`/admin/operators/${id}`, { method: "DELETE" }),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["admin", "operators"] });
      router.replace("/admin/operators");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const backLink = (
    <Link
      href="/admin/operators"
      className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="size-4" />
      All operators
    </Link>
  );

  if (detail.isError) {
    return (
      <>
        {backLink}
        <div className="rounded-xl border bg-card">
          {detail.error instanceof ApiError && detail.error.status === 404 ? (
            <EmptyState
              icon={UserX}
              title="Operator not found"
              description="This operator may have been deleted."
            />
          ) : (
            <QueryError error={detail.error} onRetry={() => detail.refetch()} />
          )}
        </div>
      </>
    );
  }

  const operator = detail.data;
  const stats = operator?.stats;
  const breakdown = operator?.statusBreakdown ?? {};
  const maxCount = Math.max(1, ...Object.values(breakdown).map((count) => count ?? 0));

  return (
    <>
      {backLink}

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {operator ? (
          <div className="flex items-center gap-4">
            <UserAvatar user={operator} className="size-14 text-lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold sm:text-3xl">{operator.name}</h1>
                <ActiveBadge active={operator.isActive} />
              </div>
              <p className="text-muted-foreground">
                Operator since {formatDate(operator.createdAt)}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <Skeleton className="size-14 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
        )}

        {operator && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil />
              Edit
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon-lg" aria-label="More actions">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem onSelect={() => setResetOpen(true)}>
                  <KeyRound />
                  Reset password
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setStatusOpen(true)}>
                  <Power />
                  {operator.isActive ? "Deactivate account" : "Activate account"}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => setDeleteOpen(true)}>
                  <Trash2 />
                  Delete operator
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Total assigned"
          value={formatNumber(stats?.totalAssigned)}
          icon={ClipboardList}
          loading={!stats}
        />
        <StatCard
          label="In progress"
          value={formatNumber(stats?.inProgress)}
          icon={Truck}
          accent="sky"
          loading={!stats}
        />
        <StatCard
          label="Completed"
          value={formatNumber(stats?.completed)}
          icon={CheckCircle2}
          accent="violet"
          loading={!stats}
        />
        <StatCard
          label="Waste collected"
          value={formatKg(stats?.collectedKg)}
          icon={Scale}
          accent="amber"
          loading={!stats}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[20rem_1fr]">
        <div className="space-y-6">
          <section className="rounded-xl border bg-card p-5">
            <h2 className="mb-4 font-heading text-lg font-semibold">Contact</h2>
            {operator ? (
              <div className="space-y-4">
                <InfoRow icon={Mail} label="Email">
                  <a href={`mailto:${operator.email}`} className="hover:text-primary">
                    {operator.email}
                  </a>
                </InfoRow>
                <InfoRow icon={Phone} label="Phone">
                  {operator.phone ? (
                    <a href={`tel:${operator.phone}`} className="hover:text-primary">
                      {operator.phone}
                    </a>
                  ) : (
                    "—"
                  )}
                </InfoRow>
                <InfoRow icon={MapPin} label="Service area">
                  {operator.area ? `${operator.area.name}, ${operator.area.city}` : "Not assigned"}
                </InfoRow>
              </div>
            ) : (
              <Skeleton className="h-32 w-full" />
            )}
          </section>

          <section className="rounded-xl border bg-card p-5">
            <h2 className="mb-4 font-heading text-lg font-semibold">Requests by status</h2>
            {!operator ? (
              <Skeleton className="h-40 w-full" />
            ) : Object.keys(breakdown).length === 0 ? (
              <p className="text-sm text-muted-foreground">No requests assigned yet.</p>
            ) : (
              <ul className="space-y-3">
                {REQUEST_STATUSES.filter((status) => breakdown[status]).map((status) => {
                  const meta = REQUEST_STATUS_META[status];
                  const count = breakdown[status] ?? 0;
                  return (
                    <li key={status}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span>{meta.label}</span>
                        <span className="font-medium tabular-nums">{count}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn("h-full rounded-full", TONE_BAR[meta.tone])}
                          style={{ width: `${(count / maxCount) * 100}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <section className="overflow-hidden rounded-xl border bg-card">
          <div className="border-b p-4">
            <h2 className="font-heading text-lg font-semibold">Assigned requests</h2>
            <p className="text-sm text-muted-foreground">Every pickup this operator has handled.</p>
          </div>
          {requests.isError ? (
            <QueryError error={requests.error} onRetry={() => requests.refetch()} />
          ) : !requests.isPending && requests.data.data.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No assigned requests"
              description="Approve a request and assign it to this operator from the Requests page."
            />
          ) : (
            <RequestsTable
              requests={requests.data?.data ?? []}
              loading={requests.isPending}
              hrefFor={(requestId) => `/admin/requests/${requestId}`}
              showCustomer
            />
          )}
          <PaginationBar meta={requests.data?.meta} onPageChange={setPage} label="requests" />
        </section>
      </div>

      {operator && (
        <>
          <EditOperatorDialog operator={operator} open={editOpen} onOpenChange={setEditOpen} />
          {resetOpen && (
            <ResetPasswordDialog operator={operator} open={resetOpen} onOpenChange={setResetOpen} />
          )}
          <ConfirmDialog
            open={statusOpen}
            onOpenChange={setStatusOpen}
            title={
              operator.isActive ? `Deactivate ${operator.name}?` : `Activate ${operator.name}?`
            }
            description={
              operator.isActive
                ? "They will be signed out immediately and can't sign in until reactivated. Approved or scheduled requests must be reassigned first."
                : "They will be able to sign in and receive new assignments again."
            }
            confirmLabel={operator.isActive ? "Deactivate" : "Activate"}
            destructive={operator.isActive}
            onConfirm={() => setStatus.mutateAsync(!operator.isActive)}
          />
          <ConfirmDialog
            open={deleteOpen}
            onOpenChange={setDeleteOpen}
            title={`Delete ${operator.name}?`}
            description={
              operator.stats.totalAssigned > 0
                ? "This operator has handled requests, so the account can't be deleted. Deactivate it instead to keep the history."
                : "This permanently removes the operator account and its login. This can't be undone."
            }
            confirmLabel="Delete operator"
            destructive
            onConfirm={() => remove.mutateAsync()}
          />
        </>
      )}
    </>
  );
}
