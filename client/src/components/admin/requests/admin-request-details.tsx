"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  FileQuestion,
  MoreHorizontal,
  Trash2,
  UserRoundCog,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { AssignOperatorDialog } from "@/components/admin/requests/assign-operator-dialog";
import { RejectRequestDialog } from "@/components/admin/requests/reject-request-dialog";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { EmptyState } from "@/components/dashboard/empty-state";
import { QueryError } from "@/components/dashboard/query-error";
import { SectionCard } from "@/components/dashboard/section-card";
import { PaymentStatusBadge, RequestStatusBadge } from "@/components/dashboard/status-badge";
import {
  CollectionCard,
  ItemsCard,
  PaymentsCard,
  PersonCard,
  PickupCard,
  ReasonAlert,
  TimelineCard,
} from "@/components/requests/request-sections";
import { RequestDetailsSkeleton } from "@/components/requests/request-details-skeleton";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { api, errorMessage, isNotFound } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { REASSIGNABLE } from "@/lib/status";
import type { PickupRequest } from "@/types/admin";

const DELETABLE = ["REJECTED", "CANCELLED"];

/** Private notes for admins; never shown to customers or operators. */
function AdminNotesCard({ request }: { request: PickupRequest }) {
  const queryClient = useQueryClient();
  const saved = request.adminNotes ?? "";
  const [notes, setNotes] = useState(saved);
  const tooLong = notes.trim().length > 1000;
  const changed = notes.trim() !== saved.trim();

  const save = useMutation({
    mutationFn: () =>
      api(`/admin/requests/${request._id}/notes`, {
        method: "PATCH",
        body: { adminNotes: notes.trim() },
      }),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["admin", "requests", "detail", request._id] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <SectionCard title="Admin notes" description="Only admins can see these">
      <div className="space-y-3">
        <Textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Internal notes about this pickup"
          rows={4}
          aria-label="Admin notes"
          aria-invalid={tooLong}
        />
        <div className="flex items-center justify-between gap-3">
          <p className={tooLong ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
            {notes.trim().length}/1000
          </p>
          <Button
            size="sm"
            onClick={() => save.mutate()}
            disabled={!changed || tooLong || save.isPending}
          >
            {save.isPending && <Spinner />}
            Save notes
          </Button>
        </div>
      </div>
    </SectionCard>
  );
}

export function AdminRequestDetails() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<"approve" | "reassign" | "reject" | "delete" | null>(null);

  const detail = useQuery({
    queryKey: ["admin", "requests", "detail", id],
    queryFn: () => api<PickupRequest>(`/admin/requests/${id}`).then((res) => res.data),
  });

  const remove = useMutation({
    mutationFn: () => api(`/admin/requests/${id}`, { method: "DELETE" }),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["admin", "requests"] });
      router.replace("/admin/requests");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const backLink = (
    <Link
      href="/admin/requests"
      className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="size-4" />
      All requests
    </Link>
  );

  if (detail.isError) {
    return (
      <>
        {backLink}
        <div className="rounded-xl border bg-card">
          {isNotFound(detail.error) ? (
            <EmptyState
              icon={FileQuestion}
              title="Request not found"
              description="This request may have been deleted, or the link is wrong."
            />
          ) : (
            <QueryError error={detail.error} onRetry={() => detail.refetch()} />
          )}
        </div>
      </>
    );
  }

  const request = detail.data;
  if (!request) {
    return (
      <>
        {backLink}
        <RequestDetailsSkeleton />
      </>
    );
  }

  const profile =
    typeof request.customer === "object" && request.customer
      ? request.customer
      : { _id: "", ...request.customerSnapshot };
  // The phone given with this request is the one the operator should call.
  const customer = { ...profile, phone: request.customerSnapshot.phone || profile.phone };
  const canDelete =
    DELETABLE.includes(request.status) &&
    !request.collectionDetails?.collectedAt &&
    !request.payments?.length;

  return (
    <>
      {backLink}

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-mono text-2xl font-bold tracking-tight sm:text-3xl">
              {request.requestNo}
            </h1>
            <RequestStatusBadge status={request.status} />
            <PaymentStatusBadge status={request.paymentStatus} />
          </div>
          <p className="text-sm text-muted-foreground">
            Submitted {formatDateTime(request.createdAt)} · last updated{" "}
            {formatDateTime(request.updatedAt)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {request.status === "REQUESTED" && (
            <>
              <Button variant="outline" onClick={() => setDialog("reject")}>
                <XCircle />
                Reject
              </Button>
              <Button onClick={() => setDialog("approve")}>
                <CheckCircle2 />
                Approve &amp; assign
              </Button>
            </>
          )}
          {REASSIGNABLE.includes(request.status) && (
            <Button variant="outline" onClick={() => setDialog("reassign")}>
              <UserRoundCog />
              Reassign operator
            </Button>
          )}
          {canDelete && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon-lg" aria-label="More actions">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
                  <Trash2 />
                  Delete request
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      <div className="space-y-6">
        <ReasonAlert request={request} />

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="min-w-0 space-y-6 lg:col-span-2">
            <ItemsCard request={request} />
            <CollectionCard request={request} />
            <PaymentsCard payments={request.payments} />
            <TimelineCard timeline={request.timeline} />
          </div>
          <div className="min-w-0 space-y-6">
            <PickupCard request={request} />
            <PersonCard title="Customer" person={customer} />
            <PersonCard
              title="Operator"
              person={request.operator}
              empty={
                request.status === "REQUESTED"
                  ? "Assigned when the request is approved"
                  : "No operator was assigned"
              }
            />
            <AdminNotesCard key={request.adminNotes ?? ""} request={request} />
          </div>
        </div>
      </div>

      {(dialog === "approve" || dialog === "reassign") && (
        <AssignOperatorDialog
          request={request}
          mode={dialog}
          open
          onOpenChange={(open) => !open && setDialog(null)}
        />
      )}
      {dialog === "reject" && (
        <RejectRequestDialog
          request={request}
          open
          onOpenChange={(open) => !open && setDialog(null)}
        />
      )}
      <ConfirmDialog
        open={dialog === "delete"}
        onOpenChange={(open) => !open && setDialog(null)}
        title={`Delete ${request.requestNo}?`}
        description="The request and its timeline are removed for good. This cannot be undone."
        confirmLabel="Delete request"
        destructive
        onConfirm={() => remove.mutateAsync()}
      />
    </>
  );
}
