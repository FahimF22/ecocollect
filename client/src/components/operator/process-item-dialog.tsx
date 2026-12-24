"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FormField } from "@/components/forms/form-field";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { formatKg } from "@/lib/format";
import { showFormError } from "@/lib/forms";
import type { CenterOption, PickupRequest, RequestItem } from "@/types/admin";

const NO_CENTER = "none";

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

const weight = z
  .string()
  .trim()
  .min(1, "Enter a weight (0 if none)")
  .refine((value) => Number.isFinite(Number(value)), "Enter a number")
  .refine((value) => Number(value) >= 0, "Weight cannot be negative");

const processSchema = (actual: number) =>
  z
    .object({
      recyclableWeight: weight,
      nonRecyclableWeight: weight,
      recyclingCenter: z.string(),
      notes: z.string().trim().max(500, "Notes must be at most 500 characters"),
    })
    .refine(
      (data) =>
        Math.abs(Number(data.recyclableWeight) + Number(data.nonRecyclableWeight) - actual) <= 0.01,
      {
        path: ["nonRecyclableWeight"],
        message: `The two weights must add up to ${formatKg(actual)}`,
      },
    );

type ProcessInput = z.infer<ReturnType<typeof processSchema>>;

export const categoryIdOf = (item: RequestItem) =>
  typeof item.category === "object" ? item.category._id : item.category;

/** Record how one collected category was sorted. Remount per opening. */
export function ProcessItemDialog({
  request,
  item,
  open,
  onOpenChange,
}: {
  request: PickupRequest;
  item: RequestItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const actual = item.actualWeight ?? 0;
  const categoryId = categoryIdOf(item);
  const form = useForm<ProcessInput>({
    resolver: zodResolver(processSchema(actual)),
    defaultValues: {
      recyclableWeight: "",
      nonRecyclableWeight: "",
      recyclingCenter: NO_CENTER,
      notes: "",
    },
  });

  const centers = useQuery({
    queryKey: ["recycling-centers", "for-category", categoryId],
    queryFn: () =>
      api<CenterOption[]>("/recycling-centers", { query: { category: categoryId } }).then(
        (res) => res.data,
      ),
    staleTime: 60_000,
  });

  const save = useMutation({
    mutationFn: (values: ProcessInput) =>
      api<PickupRequest>(`/operator/requests/${request._id}/items/${item._id}/process`, {
        method: "PATCH",
        body: {
          recyclableWeight: Number(values.recyclableWeight),
          nonRecyclableWeight: Number(values.nonRecyclableWeight),
          recyclingCenter: values.recyclingCenter === NO_CENTER ? null : values.recyclingCenter,
          ...(values.notes.trim() ? { notes: values.notes.trim() } : {}),
        },
      }),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.setQueryData(["operator", "requests", "detail", request._id], res.data);
      queryClient.invalidateQueries({ queryKey: ["operator"] });
      onOpenChange(false);
    },
    onError: (error) =>
      showFormError(error, form.setError, [
        "recyclableWeight",
        "nonRecyclableWeight",
        "recyclingCenter",
        "notes",
      ]),
  });

  /** Typing one weight fills in the other, as long as the other wasn't edited by hand. */
  const fillOther = (from: "recyclableWeight" | "nonRecyclableWeight", value: string) => {
    const other = from === "recyclableWeight" ? "nonRecyclableWeight" : "recyclableWeight";
    const number = Number(value);
    if (value.trim() === "" || !Number.isFinite(number) || number < 0 || number > actual) return;
    if (form.getFieldState(other).isDirty) return;
    form.setValue(other, String(round2(actual - number)), {
      shouldValidate: form.formState.isSubmitted,
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !save.isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Recycling: {item.categoryName}</DialogTitle>
          <DialogDescription>
            {formatKg(actual)} was collected. Split it into what was recycled and what was not.
          </DialogDescription>
        </DialogHeader>
        <form
          id="process-form"
          noValidate
          onSubmit={form.handleSubmit((values) => save.mutate(values))}
        >
          <FieldGroup className="gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              {(["recyclableWeight", "nonRecyclableWeight"] as const).map((name) => (
                <FormField
                  key={name}
                  control={form.control}
                  name={name}
                  label={name === "recyclableWeight" ? "Recyclable" : "Not recyclable"}
                >
                  {(field) => (
                    <div className="relative">
                      <Input
                        {...field}
                        onChange={(event) => {
                          field.onChange(event);
                          fillOther(name, event.target.value);
                        }}
                        inputMode="decimal"
                        placeholder="0.0"
                        className="pr-10"
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-sm text-muted-foreground">
                        kg
                      </span>
                    </div>
                  )}
                </FormField>
              ))}
            </div>
            <FormField
              control={form.control}
              name="recyclingCenter"
              label="Recycling center (optional)"
              description="Only active centers that accept this category are listed"
            >
              {({ value, onChange, id, "aria-invalid": invalid }) => (
                <Select value={value} onValueChange={onChange}>
                  <SelectTrigger id={id} aria-invalid={invalid} className="w-full">
                    <SelectValue
                      placeholder={centers.isPending ? "Loading centers…" : "Choose a center"}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_CENTER}>Not sent to a center</SelectItem>
                    {(centers.data ?? []).map((center) => (
                      <SelectItem key={center._id} value={center._id}>
                        {center.name}
                        {center.area ? ` · ${center.area.name}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </FormField>
            <FormField control={form.control} name="notes" label="Notes (optional)">
              {(field) => (
                <Textarea {...field} rows={2} placeholder="e.g. Wet cardboard was not recyclable" />
              )}
            </FormField>
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="process-form" disabled={save.isPending}>
            {save.isPending && <Spinner />}
            Mark as processed
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
