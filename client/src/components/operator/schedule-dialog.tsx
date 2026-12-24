"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FormField } from "@/components/forms/form-field";
import { TimeSlotPicker } from "@/components/forms/time-slot-picker";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { REQUEST_RULES, TIME_SLOTS } from "@/lib/config";
import { dhakaDateFromToday } from "@/lib/dates";
import { showFormError } from "@/lib/forms";
import type { PickupRequest } from "@/types/admin";

const scheduleSchema = z.object({
  date: z
    .string()
    .min(1, "Choose a date")
    .refine(
      (value) =>
        value >= dhakaDateFromToday(0) && value <= dhakaDateFromToday(REQUEST_RULES.maxDaysAhead),
      `Choose a date from today up to ${REQUEST_RULES.maxDaysAhead} days ahead`,
    ),
  timeSlot: z
    .string()
    .refine((value) => (TIME_SLOTS as readonly string[]).includes(value), "Choose a time slot"),
  note: z.string().trim().max(300, "Note must be at most 300 characters"),
});

type ScheduleInput = z.infer<typeof scheduleSchema>;

/** YYYY-MM-DD of a stored date, in Dhaka. */
const dayOf = (value: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date(value));

/** Confirm or move the pickup day and window. Remount per opening. */
export function ScheduleDialog({
  request,
  open,
  onOpenChange,
}: {
  request: PickupRequest;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const rescheduling = request.status === "SCHEDULED";
  const preferred = dayOf(request.pickup.preferredDate);
  const form = useForm<ScheduleInput>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: {
      date:
        rescheduling && request.schedule?.date
          ? dayOf(request.schedule.date)
          : preferred >= dhakaDateFromToday(0)
            ? preferred
            : dhakaDateFromToday(0),
      timeSlot: (rescheduling ? request.schedule?.timeSlot : request.pickup.timeSlot) ?? "",
      note: "",
    },
  });

  const save = useMutation({
    mutationFn: (values: ScheduleInput) =>
      api<PickupRequest>(`/operator/requests/${request._id}/schedule`, {
        method: "PATCH",
        body: {
          date: values.date,
          timeSlot: values.timeSlot,
          ...(values.note.trim() ? { note: values.note.trim() } : {}),
        },
      }),
    onSuccess: (res) => {
      toast.success(rescheduling ? "Pickup rescheduled" : "Pickup scheduled");
      queryClient.setQueryData(["operator", "requests", "detail", request._id], res.data);
      queryClient.invalidateQueries({ queryKey: ["operator"] });
      onOpenChange(false);
    },
    onError: (error) => showFormError(error, form.setError, ["date", "timeSlot", "note"]),
  });

  return (
    <Dialog open={open} onOpenChange={(next) => !save.isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {rescheduling ? "Reschedule pickup" : "Confirm pickup schedule"}
          </DialogTitle>
          <DialogDescription>
            The customer asked for{" "}
            {new Date(request.pickup.preferredDate).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              timeZone: "Asia/Dhaka",
            })}
            , {request.pickup.timeSlot}. They are notified of the time you confirm.
          </DialogDescription>
        </DialogHeader>
        <form
          id="schedule-form"
          noValidate
          onSubmit={form.handleSubmit((values) => save.mutate(values))}
        >
          <FieldGroup className="gap-5">
            <FormField control={form.control} name="date" label="Pickup date">
              {(field) => (
                <Input
                  {...field}
                  type="date"
                  min={dhakaDateFromToday(0)}
                  max={dhakaDateFromToday(REQUEST_RULES.maxDaysAhead)}
                  className="max-w-56"
                />
              )}
            </FormField>
            <FormField control={form.control} name="timeSlot" label="Time slot">
              {({ value, onChange, onBlur, id, "aria-invalid": invalid }) => (
                <TimeSlotPicker
                  id={id}
                  value={value}
                  onChange={onChange}
                  onBlur={onBlur}
                  invalid={invalid}
                  className="lg:grid-cols-3"
                />
              )}
            </FormField>
            <FormField control={form.control} name="note" label="Note for the timeline (optional)">
              {(field) => (
                <Textarea
                  {...field}
                  rows={2}
                  placeholder={rescheduling ? "Why the time changed" : "e.g. Confirmed by phone"}
                />
              )}
            </FormField>
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="schedule-form" disabled={save.isPending}>
            {save.isPending && <Spinner />}
            {rescheduling ? "Save new time" : "Confirm schedule"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
