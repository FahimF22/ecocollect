"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { PasswordInput } from "@/components/auth/password-input";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { authClient } from "@/lib/auth-client";
import { passwordSchema } from "@/lib/validations/auth";

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ["newPassword"],
    message: "Choose a password different from your current one",
  });

type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

const EMPTY: ChangePasswordInput = { currentPassword: "", newPassword: "", confirmPassword: "" };

/** Change the email/password sign-in; Google-only accounts have no password here. */
export function ChangePasswordForm() {
  const [signOutOthers, setSignOutOthers] = useState(true);
  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: EMPTY,
  });

  const accounts = useQuery({
    queryKey: ["auth", "accounts"],
    queryFn: async () => {
      const { data, error } = await authClient.listAccounts();
      if (error) throw new Error(error.message ?? "Could not load your sign-in methods");
      return data;
    },
  });

  if (accounts.isPending) return <Skeleton className="h-40 w-full" />;

  const hasPassword = accounts.data?.some((account) => account.providerId === "credential");
  if (accounts.isSuccess && !hasPassword) {
    return (
      <p className="rounded-lg bg-muted/60 p-4 text-sm text-muted-foreground">
        You sign in with Google, so there is no EcoCollect password to change. Manage your password
        in your Google account.
      </p>
    );
  }

  const submit = async (values: ChangePasswordInput) => {
    const { error } = await authClient.changePassword({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
      revokeOtherSessions: signOutOthers,
    });
    if (error) {
      if (error.code === "INVALID_PASSWORD") {
        form.setError("currentPassword", { message: "Current password is incorrect" });
      } else {
        toast.error(error.message ?? "Could not change your password");
      }
      return;
    }
    form.reset(EMPTY);
    toast.success(
      signOutOthers ? "Password changed. Other devices were signed out." : "Password changed",
    );
  };

  return (
    <form onSubmit={form.handleSubmit(submit)} noValidate>
      <FieldGroup className="gap-5">
        <FormField control={form.control} name="currentPassword" label="Current password">
          {(field) => <PasswordInput {...field} autoComplete="current-password" />}
        </FormField>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="newPassword"
            label="New password"
            description="At least 8 characters with a letter and a number"
          >
            {(field) => <PasswordInput {...field} autoComplete="new-password" />}
          </FormField>
          <FormField control={form.control} name="confirmPassword" label="Confirm new password">
            {(field) => <PasswordInput {...field} autoComplete="new-password" />}
          </FormField>
        </div>
        <Field orientation="horizontal">
          <Switch id="signout-others" checked={signOutOthers} onCheckedChange={setSignOutOthers} />
          <div>
            <FieldLabel htmlFor="signout-others">Sign out of other devices</FieldLabel>
            <FieldDescription>
              Recommended if you think someone else knows your password.
            </FieldDescription>
          </div>
        </Field>
        <div className="flex justify-end">
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Spinner />}
            Change password
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
