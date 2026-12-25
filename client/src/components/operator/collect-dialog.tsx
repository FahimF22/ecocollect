"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { useForm, useWatch, type Control } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FormField } from "@/components/forms/form-field";
import { ImagePicker } from "@/components/forms/image-picker";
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
import { ApiError, api, errorMessage } from "@/lib/api";
import { REQUEST_RULES } from "@/lib/config";
import { formatBDT, formatKg } from "@/lib/format";
import { imageFileSchema } from "@/lib/validations/image";
import type { PickupRequest } from "@/types/admin";

/** `datetime-local` value for a moment, in the browser's time zone. */
const localDateTime = (date: Date) => {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

const weight = z
  .string()
  .trim()
  .min(1, "Enter the measured weight (0 if none)")
  .refine((value) => Number.isFinite(Number(value)), "Enter a number, e.g. 2.5")
  .refine((value) => Number(value) >= 0, "Weight cannot be negative")
  .refine(
    (value) => Number(value) <= REQUEST_RULES.maxItemWeightKg,
    `At most ${REQUEST_RULES.maxItemWeightKg} kg`,
  );

const collectSchema = z
  .object({
    weights: z.array(z.object({ value: weight })),
    proof: imageFileSchema, // optional
    collectedAt: z
      .string()
      .min(1, "Enter when you collected it")
      .refine(
        (value) => new Date(value).getTime() <= Date.now() + 5 * 60_000,
        "Cannot be in the future",
      ),
    notes: z.string().trim().max(1000, "Notes must be at most 1000 characters"),
  })
  .refine((data) => data.weights.reduce((sum, item) => sum + (Number(item.value) || 0), 0) > 0, {
    path: ["weights"],
    message: "The total collected weight must be more than 0 kg",
  });

type CollectInput = z.input<typeof collectSchema>;

/** Shown after a submit attempt while nothing has been weighed yet. */
function TotalCheck({ control }: { control: Control<CollectInput> }) {
  const weights = useWatch({ control, name: "weights" });
  if (weights.some((item) => Number(item.value) > 0)) return null;
  return (
    <p role="alert" className="text-sm font-medium text-destructive">
      The total collected weight must be more than 0 kg
    </p>
  );
}

function FeePreview({
  control,
  request,
}: {
  control: Control<CollectInput>;
  request: PickupRequest;
}) {
  const weights = useWatch({ control, name: "weights" });
  const total = weights.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
  const fee = request.items.reduce(
    (sum, item, index) => sum + (Number(weights[index]?.value) || 0) * item.unitPrice,
    0,
  );
  return (
    <div className="flex items-baseline justify-between rounded-lg bg-primary/5 px-4 py-3">
      <span className="text-sm">
        Total <span className="font-semibold tabular-nums">{formatKg(total)}</span>
        <span className="text-muted-foreground">
          {" "}
          (estimated {formatKg(request.totalEstimatedWeight)})
        </span>
      </span>
      <span className="text-right">
        <span className="block font-heading text-lg font-bold tabular-nums">{formatBDT(fee)}</span>
        <span className="block text-xs text-muted-foreground">
          final fee, confirmed by the server
        </span>
      </span>
    </div>
  );
}

/** Record measured weights, a proof photo and notes. Remount per opening. */
export function CollectDialog({
  request,
  open,
  onOpenChange,
}: {
  request: PickupRequest;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const uploaded = useRef<{ file: File; url: string } | null>(null);
  const form = useForm<CollectInput>({
    resolver: zodResolver(collectSchema),
    defaultValues: {
      weights: request.items.map(() => ({ value: "" })),
      proof: null,
      collectedAt: localDateTime(new Date()),
      notes: "",
    },
  });
  // Server errors about the whole list; the "more than 0 kg" rule is checked live below.
  const listError = form.formState.errors.root?.weights?.message;

  const save = useMutation({
    mutationFn: async (values: CollectInput) => {
      const file = values.proof as File | null;
      if (file && uploaded.current?.file !== file) {
        const body = new FormData();
        body.append("image", file);
        body.append("purpose", "collection-proof");
        const { data } = await api<{ url: string }>("/uploads/image", { method: "POST", body });
        uploaded.current = { file, url: data.url };
      }
      const notes = values.notes.trim();
      return api<PickupRequest>(`/operator/requests/${request._id}/collect`, {
        method: "PATCH",
        body: {
          items: request.items.map((item, index) => ({
            itemId: item._id,
            actualWeight: Number(values.weights[index]?.value),
          })),
          ...(file && uploaded.current ? { proofImage: uploaded.current.url } : {}),
          collectedAt: new Date(values.collectedAt).toISOString(),
          ...(notes ? { notes } : {}),
        },
      });
    },
    onSuccess: (res) => {
      toast.success(`Collection recorded. Final fee ${formatBDT(res.data.finalFee)}.`);
      queryClient.setQueryData(["operator", "requests", "detail", request._id], res.data);
      queryClient.invalidateQueries({ queryKey: ["operator"] });
      onOpenChange(false);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.errors?.length) {
        for (const issue of error.errors) {
          const match = issue.field.match(/^items\.(\d+)\./);
          if (match) form.setError(`weights.${Number(match[1])}.value`, { message: issue.message });
          else if (issue.field === "proofImage") form.setError("proof", { message: issue.message });
          else if (issue.field === "collectedAt")
            form.setError("collectedAt", { message: issue.message });
          else if (issue.field === "items")
            form.setError("root.weights", { message: issue.message });
        }
      }
      toast.error(errorMessage(error));
    },
  });

  return (
    <Dialog open={open} onOpenChange={(next) => !save.isPending && onOpenChange(next)}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Record collection</DialogTitle>
          <DialogDescription>
            Weigh each category on site. The final fee uses these weights and the prices saved on
            the request, and the customer is asked to pay it.
          </DialogDescription>
        </DialogHeader>
        <form
          id="collect-form"
          noValidate
          onSubmit={form.handleSubmit((values) => save.mutate(values))}
        >
          <FieldGroup className="gap-5">
            <div className="space-y-3">
              {request.items.map((item, index) => (
                <FormField
                  key={item._id}
                  control={form.control}
                  name={`weights.${index}.value`}
                  label={
                    <span className="flex w-full justify-between gap-2">
                      <span>{item.categoryName}</span>
                      <span className="font-normal text-muted-foreground">
                        estimated {formatKg(item.estimatedWeight)} · {formatBDT(item.unitPrice)}/kg
                      </span>
                    </span>
                  }
                >
                  {(field) => (
                    <div className="relative max-w-48">
                      <Input {...field} inputMode="decimal" placeholder="0.0" className="pr-10" />
                      <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-sm text-muted-foreground">
                        kg
                      </span>
                    </div>
                  )}
                </FormField>
              ))}
              {form.formState.isSubmitted && <TotalCheck control={form.control} />}
              {listError && (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {listError}
                </p>
              )}
            </div>

            <FeePreview control={form.control} request={request} />

            <div className="grid gap-5 sm:grid-cols-[12rem_1fr]">
              <FormField control={form.control} name="proof" label="Proof photo (optional)">
                {({ value, onChange, id, "aria-invalid": invalid }) => (
                  <ImagePicker
                    id={id}
                    value={value}
                    onChange={onChange}
                    invalid={invalid}
                    aspect="square"
                  />
                )}
              </FormField>
              <div className="space-y-5">
                <FormField control={form.control} name="collectedAt" label="Collected at">
                  {(field) => (
                    <Input
                      {...field}
                      type="datetime-local"
                      max={localDateTime(new Date())}
                      className="max-w-64"
                    />
                  )}
                </FormField>
                <FormField control={form.control} name="notes" label="Notes (optional)">
                  {(field) => (
                    <Textarea
                      {...field}
                      rows={3}
                      placeholder="e.g. Two sacks of paper, one bag of bottles"
                    />
                  )}
                </FormField>
              </div>
            </div>
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="collect-form" disabled={save.isPending}>
            {save.isPending && <Spinner />}
            {save.isPending ? "Saving…" : "Record collection"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
