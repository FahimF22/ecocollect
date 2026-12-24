"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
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
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { showFormError } from "@/lib/forms";
import type { AdminArea } from "@/types/admin";

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Area name must be at least 2 characters")
    .max(80, "Area name must be at most 80 characters"),
  city: z
    .string()
    .trim()
    .min(2, "City must be at least 2 characters")
    .max(80, "City must be at most 80 characters"),
  description: z.string().trim().max(400, "Description must be at most 400 characters"),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

const toValues = (area?: AdminArea | null): FormValues => ({
  name: area?.name ?? "",
  city: area?.city ?? "",
  description: area?.description ?? "",
  isActive: area?.isActive ?? true,
});

interface AreaFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  area: AdminArea | null;
  /** Existing cities, suggested while typing. */
  cities: string[];
}

export function AreaFormDialog({ open, onOpenChange, area, cities }: AreaFormDialogProps) {
  const queryClient = useQueryClient();
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toValues() });

  useEffect(() => {
    if (open) form.reset(toValues(area));
  }, [open, area, form]);

  const save = useMutation({
    mutationFn: (values: FormValues) =>
      area
        ? api(`/admin/areas/${area._id}`, { method: "PATCH", body: values })
        : api("/admin/areas", { method: "POST", body: values }),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["admin", "areas"] });
      onOpenChange(false);
    },
    onError: (error) => showFormError(error, form.setError, ["name", "city", "description"]),
  });

  return (
    <Dialog open={open} onOpenChange={(next) => !save.isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{area ? `Edit ${area.name}` : "New service area"}</DialogTitle>
          <DialogDescription>
            Customers choose their pickup area from active areas only.
          </DialogDescription>
        </DialogHeader>

        <form
          id="area-form"
          onSubmit={form.handleSubmit((values) => save.mutate(values))}
          noValidate
        >
          <FieldGroup className="gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField control={form.control} name="name" label="Area name">
                {(field) => <Input {...field} placeholder="e.g. Dhanmondi" />}
              </FormField>
              <FormField control={form.control} name="city" label="City">
                {(field) => (
                  <>
                    <Input {...field} list="city-options" placeholder="e.g. Dhaka" />
                    <datalist id="city-options">
                      {cities.map((city) => (
                        <option key={city} value={city} />
                      ))}
                    </datalist>
                  </>
                )}
              </FormField>
            </div>
            <FormField control={form.control} name="description" label="Description (optional)">
              {(field) => (
                <Textarea {...field} rows={3} placeholder="Neighbourhoods or landmarks covered" />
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
                      Inactive areas are hidden from the pickup request form.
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
          <Button type="submit" form="area-form" disabled={save.isPending}>
            {save.isPending && <Spinner />}
            {area ? "Save changes" : "Create area"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
