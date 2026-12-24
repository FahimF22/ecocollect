"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { api, errorMessage } from "@/lib/api";
import type { AssignableOperator, PickupRequest } from "@/types/admin";

interface AssignOperatorDialogProps {
  request: PickupRequest;
  /** approve: REQUESTED → APPROVED with an operator. reassign: swap the operator, keep the status. */
  mode: "approve" | "reassign";
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const COPY = {
  approve: {
    title: "Approve and assign",
    description:
      "Pick the operator who will collect this pickup. The customer and operator are notified.",
    action: "Approve request",
    endpoint: "approve",
  },
  reassign: {
    title: "Reassign operator",
    description: "Move this pickup to another operator. The schedule and status stay the same.",
    action: "Reassign",
    endpoint: "reassign",
  },
} as const;

function OperatorOption({ operator }: { operator: AssignableOperator }) {
  return (
    <span className="flex min-w-0 flex-col items-start">
      <span className="truncate font-medium">{operator.name}</span>
      <span className="truncate text-xs text-muted-foreground">
        {operator.area ? `${operator.area.name}, ${operator.area.city}` : "No area"} ·{" "}
        {operator.inProgress} in progress
      </span>
    </span>
  );
}

/** Operator picker for approving or reassigning a request. Remount per opening. */
export function AssignOperatorDialog({
  request,
  mode,
  open,
  onOpenChange,
}: AssignOperatorDialogProps) {
  const queryClient = useQueryClient();
  const copy = COPY[mode];
  const currentId = request.operator?._id;
  const [operatorId, setOperatorId] = useState("");
  const [note, setNote] = useState("");
  const [touched, setTouched] = useState(false);

  const operators = useQuery({
    queryKey: ["admin", "operators", "assignable"],
    queryFn: () => api<AssignableOperator[]>("/admin/operators/assignable").then((res) => res.data),
  });

  const choices = (operators.data ?? []).filter((operator) => operator._id !== currentId);
  const inArea = choices.filter((operator) => operator.area?._id === request.pickup.area);
  const elsewhere = choices.filter((operator) => operator.area?._id !== request.pickup.area);
  const noteTooLong = note.trim().length > 300;
  const missing = touched && !operatorId;

  const submit = useMutation({
    mutationFn: () =>
      api(`/admin/requests/${request._id}/${copy.endpoint}`, {
        method: "PATCH",
        body: { operatorId, ...(note.trim() && { note: note.trim() }) },
      }),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["admin", "requests"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "operators"] });
      onOpenChange(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const confirm = () => {
    setTouched(true);
    if (!operatorId || noteTooLong) return;
    submit.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !submit.isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <p className="flex items-center gap-2 rounded-lg bg-muted/60 px-3 py-2 text-sm">
            <MapPin className="size-4 shrink-0 text-muted-foreground" />
            Pickup in{" "}
            <span className="font-medium">
              {request.pickup.areaName}, {request.pickup.city}
            </span>
          </p>

          <Field data-invalid={missing}>
            <FieldLabel htmlFor="assign-operator">Operator</FieldLabel>
            <Select value={operatorId} onValueChange={setOperatorId} disabled={operators.isPending}>
              <SelectTrigger
                id="assign-operator"
                className="h-auto min-h-9 w-full py-1.5"
                aria-invalid={missing}
              >
                <SelectValue
                  placeholder={operators.isPending ? "Loading operators…" : "Choose an operator"}
                />
              </SelectTrigger>
              <SelectContent position="popper" className="max-h-72">
                {inArea.length > 0 && (
                  <SelectGroup>
                    <SelectLabel>Works in this area</SelectLabel>
                    {inArea.map((operator) => (
                      <SelectItem key={operator._id} value={operator._id}>
                        <OperatorOption operator={operator} />
                      </SelectItem>
                    ))}
                  </SelectGroup>
                )}
                {elsewhere.length > 0 && (
                  <SelectGroup>
                    <SelectLabel>Other operators</SelectLabel>
                    {elsewhere.map((operator) => (
                      <SelectItem key={operator._id} value={operator._id}>
                        <OperatorOption operator={operator} />
                      </SelectItem>
                    ))}
                  </SelectGroup>
                )}
              </SelectContent>
            </Select>
            {operators.isError ? (
              <FieldError>{errorMessage(operators.error)}</FieldError>
            ) : missing ? (
              <FieldError>Choose an operator</FieldError>
            ) : operators.isSuccess && choices.length === 0 ? (
              <FieldError>
                No other active operator is available. Create or activate one first.
              </FieldError>
            ) : (
              <FieldDescription>Only active operators are listed.</FieldDescription>
            )}
          </Field>

          <Field data-invalid={noteTooLong}>
            <FieldLabel htmlFor="assign-note">Note (optional)</FieldLabel>
            <Textarea
              id="assign-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Shown in the request timeline"
              rows={3}
              aria-invalid={noteTooLong}
            />
            {noteTooLong ? (
              <FieldError>Note must be at most 300 characters</FieldError>
            ) : (
              <FieldDescription>{note.trim().length}/300</FieldDescription>
            )}
          </Field>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submit.isPending}>
            Cancel
          </Button>
          <Button onClick={confirm} disabled={submit.isPending}>
            {submit.isPending && <Spinner />}
            {copy.action}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
