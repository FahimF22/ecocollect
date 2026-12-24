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

/** Cancel a request before collection, with an optional reason. Remount per opening. */
export function CancelRequestDialog({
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
  const tooLong = reason.trim().length > 500;

  const cancel = useMutation({
    mutationFn: () =>
      api<PickupRequest>(`/requests/${request._id}/cancel`, {
        method: "PATCH",
        body: reason.trim() ? { reason: reason.trim() } : {},
      }),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.setQueryData(["customer", "requests", "detail", request._id], res.data);
      queryClient.invalidateQueries({ queryKey: ["customer"] });
      onOpenChange(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <Dialog open={open} onOpenChange={(next) => !cancel.isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Cancel {request.requestNo}?</DialogTitle>
          <DialogDescription>
            {request.operator
              ? "Your operator will be told not to come. This cannot be undone."
              : "We will stop processing this request. This cannot be undone."}
          </DialogDescription>
        </DialogHeader>

        <Field data-invalid={tooLong}>
          <FieldLabel htmlFor="cancel-reason">Reason (optional)</FieldLabel>
          <Textarea
            id="cancel-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="For example: I sold the items, or I will not be home"
            rows={3}
            aria-invalid={tooLong}
          />
          {tooLong ? (
            <FieldError>Reason must be at most 500 characters</FieldError>
          ) : (
            <FieldDescription>Helps us improve the service.</FieldDescription>
          )}
        </Field>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={cancel.isPending}>
            Keep request
          </Button>
          <Button
            variant="destructive"
            className="bg-destructive text-white hover:bg-destructive/90"
            onClick={() => cancel.mutate()}
            disabled={tooLong || cancel.isPending}
          >
            {cancel.isPending && <Spinner />}
            Cancel request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
