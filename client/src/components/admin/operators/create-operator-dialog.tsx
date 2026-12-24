"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, KeyRound, Wand2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { PasswordInput } from "@/components/auth/password-input";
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
import { generatePassword } from "@/lib/password-generator";
import { normalizePhone } from "@/lib/validations/auth";
import type { AdminOperator } from "@/types/admin";
import { AreaSelect } from "@/components/forms/area-select";
import { createOperatorSchema, NO_AREA, type CreateOperatorInput } from "./operator-schemas";

const EMPTY: CreateOperatorInput = { name: "", email: "", phone: "", area: NO_AREA, password: "" };

interface CreateOperatorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Create an operator login, then show the sign-in details to pass on. */
export function CreateOperatorDialog({ open, onOpenChange }: CreateOperatorDialogProps) {
  const queryClient = useQueryClient();
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const form = useForm<CreateOperatorInput>({
    resolver: zodResolver(createOperatorSchema),
    defaultValues: EMPTY,
    mode: "onTouched",
  });

  // A fresh password each time the dialog opens. (The parent remounts this
  // component per opening, which also clears the "created" screen.)
  useEffect(() => {
    if (open) form.reset({ ...EMPTY, password: generatePassword() });
  }, [open, form]);

  const create = useMutation({
    mutationFn: (values: CreateOperatorInput) =>
      api<AdminOperator>("/admin/operators", {
        method: "POST",
        body: {
          name: values.name.trim(),
          email: values.email.trim().toLowerCase(),
          phone: normalizePhone(values.phone),
          password: values.password,
          area: values.area === NO_AREA ? null : values.area,
        },
      }),
    onSuccess: (res, values) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["admin", "operators"] });
      setCreated({ email: res.data.email, password: values.password });
    },
    onError: (error) =>
      showFormError(error, form.setError, ["name", "email", "phone", "password", "area"]),
  });

  const copyDetails = async () => {
    if (!created) return;
    await navigator.clipboard.writeText(
      `EcoCollect operator sign-in\nEmail: ${created.email}\nTemporary password: ${created.password}`,
    );
    setCopied(true);
    toast.success("Sign-in details copied");
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !create.isPending && onOpenChange(next)}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-lg">
        {created ? (
          <>
            <DialogHeader>
              <DialogTitle>Operator account created</DialogTitle>
              <DialogDescription>
                Share these sign-in details with the operator. The password is shown only once; they
                should change it from their profile after signing in.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 rounded-xl border bg-muted/50 p-4 font-mono text-sm">
              <p>
                <span className="text-muted-foreground">Email: </span>
                {created.email}
              </p>
              <p>
                <span className="text-muted-foreground">Temporary password: </span>
                {created.password}
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={copyDetails}>
                {copied ? <Check /> : <Copy />}
                {copied ? "Copied" : "Copy details"}
              </Button>
              <Button onClick={() => onOpenChange(false)}>Done</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>New operator</DialogTitle>
              <DialogDescription>
                Operators collect and weigh waste. Only admins can create operator accounts.
              </DialogDescription>
            </DialogHeader>

            <form
              id="operator-form"
              onSubmit={form.handleSubmit((values) => create.mutate(values))}
              noValidate
            >
              <FieldGroup className="gap-5">
                <FormField control={form.control} name="name" label="Full name">
                  {(field) => (
                    <Input {...field} autoComplete="off" placeholder="e.g. Rafiq Islam" />
                  )}
                </FormField>
                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField control={form.control} name="email" label="Email">
                    {(field) => (
                      <Input
                        {...field}
                        type="email"
                        autoComplete="off"
                        placeholder="name@example.com"
                      />
                    )}
                  </FormField>
                  <FormField control={form.control} name="phone" label="Phone">
                    {(field) => <Input {...field} type="tel" placeholder="01712345678" />}
                  </FormField>
                </div>
                <FormField
                  control={form.control}
                  name="area"
                  label="Service area (optional)"
                  description="Helps you pick the right operator when assigning requests."
                >
                  {({ value, onChange, id, "aria-invalid": invalid }) => (
                    <AreaSelect id={id} value={value} onChange={onChange} invalid={invalid} />
                  )}
                </FormField>
                <FormField
                  control={form.control}
                  name="password"
                  label="Temporary password"
                  description="At least 8 characters with a letter and a number."
                >
                  {(field) => (
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <PasswordInput {...field} autoComplete="new-password" />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-9"
                        onClick={() =>
                          form.setValue("password", generatePassword(), { shouldValidate: true })
                        }
                      >
                        <Wand2 />
                        Generate
                      </Button>
                    </div>
                  )}
                </FormField>
              </FieldGroup>
            </form>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={create.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" form="operator-form" disabled={create.isPending}>
                {create.isPending ? <Spinner /> : <KeyRound />}
                Create operator
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
