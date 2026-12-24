"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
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
import { api } from "@/lib/api";
import { showFormError } from "@/lib/forms";
import { normalizePhone } from "@/lib/validations/auth";
import type { AdminOperator } from "@/types/admin";
import { AreaSelect } from "@/components/forms/area-select";
import { NO_AREA, operatorDetailsSchema, type OperatorDetailsInput } from "./operator-schemas";

const toValues = (operator: AdminOperator): OperatorDetailsInput => ({
  name: operator.name,
  email: operator.email,
  phone: operator.phone ?? "",
  area: operator.area?._id ?? NO_AREA,
});

interface EditOperatorDialogProps {
  operator: AdminOperator;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditOperatorDialog({ operator, open, onOpenChange }: EditOperatorDialogProps) {
  const queryClient = useQueryClient();
  const form = useForm<OperatorDetailsInput>({
    resolver: zodResolver(operatorDetailsSchema),
    defaultValues: toValues(operator),
  });

  useEffect(() => {
    if (open) form.reset(toValues(operator));
  }, [open, operator, form]);

  const save = useMutation({
    mutationFn: (values: OperatorDetailsInput) =>
      api(`/admin/operators/${operator._id}`, {
        method: "PATCH",
        body: {
          name: values.name.trim(),
          email: values.email.trim().toLowerCase(),
          phone: normalizePhone(values.phone),
          area: values.area === NO_AREA ? null : values.area,
        },
      }),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["admin", "operators"] });
      onOpenChange(false);
    },
    onError: (error) => showFormError(error, form.setError, ["name", "email", "phone", "area"]),
  });

  return (
    <Dialog open={open} onOpenChange={(next) => !save.isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit operator</DialogTitle>
          <DialogDescription>
            Update {operator.name}&apos;s contact details and service area.
          </DialogDescription>
        </DialogHeader>
        <form
          id="edit-operator-form"
          onSubmit={form.handleSubmit((values) => save.mutate(values))}
          noValidate
        >
          <FieldGroup className="gap-5">
            <FormField control={form.control} name="name" label="Full name">
              {(field) => <Input {...field} />}
            </FormField>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField control={form.control} name="email" label="Email">
                {(field) => <Input {...field} type="email" />}
              </FormField>
              <FormField control={form.control} name="phone" label="Phone">
                {(field) => <Input {...field} type="tel" />}
              </FormField>
            </div>
            <FormField control={form.control} name="area" label="Service area">
              {({ value, onChange, id, "aria-invalid": invalid }) => (
                <AreaSelect id={id} value={value} onChange={onChange} invalid={invalid} />
              )}
            </FormField>
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="edit-operator-form" disabled={save.isPending}>
            {save.isPending && <Spinner />}
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
