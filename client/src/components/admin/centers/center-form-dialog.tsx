"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useAreaOptions, useCategoryOptions } from "@/components/admin/use-admin-options";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { showFormError } from "@/lib/forms";
import type { AdminCenter } from "@/types/admin";

const NO_AREA = "none";

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Center name must be at least 2 characters")
    .max(100, "Center name must be at most 100 characters"),
  address: z
    .string()
    .trim()
    .min(5, "Address must be at least 5 characters")
    .max(250, "Address must be at most 250 characters"),
  area: z.string(),
  phone: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || /^\+?[\d\s-]{6,20}$/.test(value),
      "Enter a valid phone number",
    ),
  email: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || z.email().safeParse(value).success,
      "Enter a valid email address",
    ),
  capacityKg: z
    .string()
    .trim()
    .refine((value) => value === "" || Number(value) >= 0, "Capacity cannot be negative"),
  description: z.string().trim().max(400, "Description must be at most 400 characters"),
  acceptedCategories: z.array(z.string()),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

const FIELDS = [
  "name",
  "address",
  "area",
  "phone",
  "email",
  "capacityKg",
  "description",
  "acceptedCategories",
] as const;

const toValues = (center?: AdminCenter | null): FormValues => ({
  name: center?.name ?? "",
  address: center?.address ?? "",
  area: center?.area?._id ?? NO_AREA,
  phone: center?.phone ?? "",
  email: center?.email ?? "",
  capacityKg: center?.capacityKg != null ? String(center.capacityKg) : "",
  description: center?.description ?? "",
  acceptedCategories: center?.acceptedCategories.map((category) => category._id) ?? [],
  isActive: center?.isActive ?? true,
});

interface CenterFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  center: AdminCenter | null;
}

export function CenterFormDialog({ open, onOpenChange, center }: CenterFormDialogProps) {
  const queryClient = useQueryClient();
  const categories = useCategoryOptions();
  const areas = useAreaOptions();
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toValues() });

  useEffect(() => {
    if (open) form.reset(toValues(center));
  }, [open, center, form]);

  const save = useMutation({
    mutationFn: (values: FormValues) => {
      const body = {
        ...values,
        area: values.area === NO_AREA ? null : values.area,
        capacityKg: values.capacityKg === "" ? null : Number(values.capacityKg),
      };
      return center
        ? api(`/admin/recycling-centers/${center._id}`, { method: "PATCH", body })
        : api("/admin/recycling-centers", { method: "POST", body });
    },
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["admin", "centers"] });
      onOpenChange(false);
    },
    onError: (error) => showFormError(error, form.setError, FIELDS),
  });

  return (
    <Dialog open={open} onOpenChange={(next) => !save.isPending && onOpenChange(next)}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{center ? `Edit ${center.name}` : "New recycling center"}</DialogTitle>
          <DialogDescription>
            Operators choose an active center that accepts the category when they record recycling.
          </DialogDescription>
        </DialogHeader>

        <form
          id="center-form"
          onSubmit={form.handleSubmit((values) => save.mutate(values))}
          noValidate
        >
          <FieldGroup className="gap-5">
            <FormField control={form.control} name="name" label="Name">
              {(field) => <Input {...field} placeholder="e.g. GreenLoop Plastic Recovery Hub" />}
            </FormField>

            <div className="grid gap-5 sm:grid-cols-[1fr_14rem]">
              <FormField control={form.control} name="address" label="Address">
                {(field) => <Input {...field} placeholder="Street, area, city" />}
              </FormField>
              <FormField control={form.control} name="area" label="Service area">
                {({ value, onChange, id, "aria-invalid": invalid }) => (
                  <Select value={value} onValueChange={onChange}>
                    <SelectTrigger id={id} aria-invalid={invalid} className="w-full">
                      <SelectValue placeholder="Choose an area" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_AREA}>No specific area</SelectItem>
                      {(areas.data ?? []).map((area) => (
                        <SelectItem key={area._id} value={area._id}>
                          {area.name}, {area.city}
                          {!area.isActive && " (inactive)"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </FormField>
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <FormField control={form.control} name="phone" label="Phone (optional)">
                {(field) => <Input {...field} type="tel" placeholder="02-9876543" />}
              </FormField>
              <FormField control={form.control} name="email" label="Email (optional)">
                {(field) => <Input {...field} type="email" placeholder="info@center.com" />}
              </FormField>
              <FormField control={form.control} name="capacityKg" label="Monthly capacity (kg)">
                {(field) => <Input {...field} type="number" min="0" placeholder="e.g. 50000" />}
              </FormField>
            </div>

            <FormField
              control={form.control}
              name="acceptedCategories"
              label="Accepted categories"
              description="Leave all unticked if the center accepts every category."
            >
              {({ value, onChange }) =>
                categories.isPending ? (
                  <Skeleton className="h-20 w-full" />
                ) : (
                  <div className="grid gap-2 sm:grid-cols-3">
                    {(categories.data ?? []).map((category) => {
                      const checked = value.includes(category._id);
                      return (
                        <label
                          key={category._id}
                          className="flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm has-data-[state=checked]:border-primary/40 has-data-[state=checked]:bg-secondary/60"
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(next) =>
                              onChange(
                                next
                                  ? [...value, category._id]
                                  : value.filter((id) => id !== category._id),
                              )
                            }
                          />
                          {category.name}
                        </label>
                      );
                    })}
                  </div>
                )
              }
            </FormField>

            <FormField control={form.control} name="description" label="Description (optional)">
              {(field) => <Textarea {...field} rows={2} placeholder="What the center does" />}
            </FormField>

            <FormField control={form.control} name="isActive">
              {({ value, onChange, id }) => (
                <label
                  htmlFor={id}
                  className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border p-3"
                >
                  <span>
                    <span className="block text-sm font-medium">Active</span>
                    <span className="block text-xs text-muted-foreground">
                      Inactive centers can&apos;t be chosen when recording recycling.
                    </span>
                  </span>
                  <Switch id={id} checked={value} onCheckedChange={onChange} />
                </label>
              )}
            </FormField>
          </FieldGroup>
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="center-form" disabled={save.isPending}>
            {save.isPending && <Spinner />}
            {center ? "Save changes" : "Create center"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
