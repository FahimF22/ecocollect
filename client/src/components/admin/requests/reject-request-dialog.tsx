"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { api, errorMessage } from "@/lib/api";
import type { PickupRequest } from "@/types/admin";

const reasonError = (reason: string) => {
  const length = reason.trim().length;
  if (length < 5) return "Reason must be at least 5 characters";
  if (length > 500) return "Reason must be at most 500 characters";
  return null;
};

/** Reject a new request with a reason the customer can read. Remount per opening. */
export function RejectRequestDialog({
  request,
  open,
  onOpenChange,
}: {
  request: PickupRequest;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const error = touched ? reasonError(reason) : null;

  const reject = useMutation({
    mutationFn: () =>
      api(`/admin/requests/${request._id}/reject`, {
        method: "PATCH",
        body: { reason: reason.trim() },
      }),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["admin", "requests"] });
      onOpenChange(false);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const confirm = () => {
    setTouched(true);
    if (reasonError(reason)) return;
    reject.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !reject.isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reject {request.requestNo}?</DialogTitle>
          <DialogDescription>
            The customer is notified and sees this reason. A rejected request cannot be reopened.
          </DialogDescription>
        </DialogHeader>

        <Field data-invalid={Boolean(error)}>
          <FieldLabel htmlFor="reject-reason">Reason</FieldLabel>
          <Textarea
            id="reject-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            onBlur={() => setTouched(true)}
            placeholder="For example: we do not serve this address yet"
            rows={4}
            aria-invalid={Boolean(error)}
          />
          {error ? (
            <FieldError>{error}</FieldError>
          ) : (
            <FieldDescription>{reason.trim().length}/500</FieldDescription>
          )}
        </Field>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={reject.isPending}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            className="bg-destructive text-white hover:bg-destructive/90"
            onClick={confirm}
            disabled={reject.isPending}
          >
            {reject.isPending && <Spinner />}
            Reject request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
