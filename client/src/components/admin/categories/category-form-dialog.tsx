"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { showFormError } from "@/lib/forms";
import { imageFileSchema } from "@/lib/validations/image";
import type { AdminCategory } from "@/types/admin";

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(60, "Category name must be at most 60 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(600, "Description must be at most 600 characters"),
  pricePerKg: z
    .string()
    .trim()
    .min(1, "Price is required")
    .refine((value) => Number(value) > 0, "Price must be greater than 0")
    .refine((value) => Number(value) <= 100_000, "Price is too high"),
  acceptedExamples: z
    .string()
    .refine(
      (value) => value.split("\n").filter((line) => line.trim()).length <= 15,
      "Add at most 15 examples",
    )
    .refine(
      (value) => value.split("\n").every((line) => line.trim().length <= 60),
      "Each example must be at most 60 characters",
    ),
  isActive: z.boolean(),
  image: imageFileSchema,
});

/** New categories must have an image; when editing, the current one is kept. */
const createSchema = schema.refine((values) => values.image !== null, {
  path: ["image"],
  message: "Category image is required",
});

type FormValues = z.infer<typeof schema>;

const FIELDS = ["name", "description", "pricePerKg", "acceptedExamples", "image"] as const;

const toValues = (category?: AdminCategory | null): FormValues => ({
  name: category?.name ?? "",
  description: category?.description ?? "",
  pricePerKg: category ? String(category.pricePerKg) : "",
  acceptedExamples: category?.acceptedExamples.join("\n") ?? "",
  isActive: category?.isActive ?? true,
  image: null,
});

interface CategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The category to edit, or null to create a new one. */
  category: AdminCategory | null;
}

export function CategoryFormDialog({ open, onOpenChange, category }: CategoryFormDialogProps) {
  const queryClient = useQueryClient();
  const editing = Boolean(category);

  const form = useForm<FormValues>({
    resolver: (values, context, options) =>
      zodResolver(editing ? schema : createSchema)(values, context, options),
    defaultValues: toValues(),
  });

  useEffect(() => {
    if (open) form.reset(toValues(category));
  }, [open, category, form]);

  const save = useMutation({
    mutationFn: (values: FormValues) => {
      const body = new FormData();
      body.set("name", values.name);
      body.set("description", values.description);
      body.set("pricePerKg", values.pricePerKg);
      body.set(
        "acceptedExamples",
        JSON.stringify(values.acceptedExamples.split("\n").map((line) => line.trim())),
      );
      body.set("isActive", String(values.isActive));
      if (values.image) body.set("image", values.image);

      return category
        ? api<AdminCategory>(`/admin/categories/${category._id}`, { method: "PATCH", body })
        : api<AdminCategory>("/admin/categories", { method: "POST", body });
    },
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
      onOpenChange(false);
    },
    onError: (error) => showFormError(error, form.setError, FIELDS),
  });

  const onSubmit = form.handleSubmit((values) => save.mutate(values));

  return (
    <Dialog open={open} onOpenChange={(next) => !save.isPending && onOpenChange(next)}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${category?.name}` : "New waste category"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Changes apply to new requests. Existing requests keep the price they were created with."
              : "Customers can request pickups for active categories. An image is required."}
          </DialogDescription>
        </DialogHeader>

        <form id="category-form" onSubmit={onSubmit} noValidate>
          <FieldGroup className="gap-5">
            <div className="grid gap-5 sm:grid-cols-[1fr_11rem]">
              <FormField control={form.control} name="name" label="Name">
                {(field) => <Input {...field} placeholder="e.g. Plastic" />}
              </FormField>
              <FormField control={form.control} name="pricePerKg" label="Price per kg (৳)">
                {(field) => (
                  <Input
                    {...field}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.5"
                    placeholder="e.g. 20"
                  />
                )}
              </FormField>
            </div>

            <FormField control={form.control} name="description" label="Description">
              {(field) => (
                <Textarea
                  {...field}
                  rows={3}
                  placeholder="What this category covers and how it is recycled"
                />
              )}
            </FormField>

            <FormField
              control={form.control}
              name="acceptedExamples"
              label="Accepted examples"
              description="One per line, e.g. PET bottles. Shown to customers on the categories page."
            >
              {(field) => (
                <Textarea {...field} rows={4} placeholder={"PET bottles\nShampoo bottles"} />
              )}
            </FormField>

            <FormField control={form.control} name="image" label="Image" className="sm:max-w-sm">
              {({ value, onChange, id, "aria-invalid": invalid }) => (
                <ImagePicker
                  id={id}
                  value={value}
                  onChange={onChange}
                  currentUrl={category?.image}
                  invalid={invalid}
                />
              )}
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
                      Inactive categories are hidden from customers and can&apos;t be requested.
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
          <Button type="submit" form="category-form" disabled={save.isPending}>
            {save.isPending && <Spinner />}
            {editing ? "Save changes" : "Create category"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
