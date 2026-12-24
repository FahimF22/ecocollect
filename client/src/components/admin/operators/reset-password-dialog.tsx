"use client";

import { useMutation } from "@tanstack/react-query";
import { Check, Copy, Wand2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PasswordInput } from "@/components/auth/password-input";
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
import { Spinner } from "@/components/ui/spinner";
import { api, errorMessage } from "@/lib/api";
import { generatePassword } from "@/lib/password-generator";
import { passwordSchema } from "@/lib/validations/auth";
import type { AdminOperator } from "@/types/admin";

interface ResetPasswordDialogProps {
  operator: AdminOperator;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Set a new temporary password; the operator is signed out everywhere. Remount per opening. */
export function ResetPasswordDialog({ operator, open, onOpenChange }: ResetPasswordDialogProps) {
  const [password, setPassword] = useState(() => generatePassword());
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const check = passwordSchema.safeParse(password);

  const reset = useMutation({
    mutationFn: () =>
      api(`/admin/operators/${operator._id}/password`, { method: "PATCH", body: { password } }),
    onSuccess: (res) => {
      toast.success(res.message);
      setDone(true);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const copy = async () => {
    await navigator.clipboard.writeText(
      `Email: ${operator.email}\nTemporary password: ${password}`,
    );
    setCopied(true);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !reset.isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{done ? "Password reset" : "Reset password"}</DialogTitle>
          <DialogDescription>
            {done
              ? `Share the new temporary password with ${operator.name}. They were signed out of every device.`
              : `${operator.name} will be signed out everywhere and must sign in with the new password.`}
          </DialogDescription>
        </DialogHeader>

        {done ? (
          <div className="rounded-xl border bg-muted/50 p-4 font-mono text-sm">
            <p>
              <span className="text-muted-foreground">Email: </span>
              {operator.email}
            </p>
            <p>
              <span className="text-muted-foreground">Temporary password: </span>
              {password}
            </p>
          </div>
        ) : (
          <Field data-invalid={!check.success}>
            <FieldLabel htmlFor="reset-password">New temporary password</FieldLabel>
            <div className="flex gap-2">
              <div className="flex-1">
                <PasswordInput
                  id="reset-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  aria-invalid={!check.success}
                />
              </div>
              <Button
                type="button"
                variant="outline"
                className="h-9"
                onClick={() => setPassword(generatePassword())}
              >
                <Wand2 />
                Generate
              </Button>
            </div>
            {check.success ? (
              <FieldDescription>At least 8 characters with a letter and a number.</FieldDescription>
            ) : (
              <FieldError>{check.error.issues[0]?.message}</FieldError>
            )}
          </Field>
        )}

        <DialogFooter>
          {done ? (
            <>
              <Button variant="outline" onClick={copy}>
                {copied ? <Check /> : <Copy />}
                {copied ? "Copied" : "Copy details"}
              </Button>
              <Button onClick={() => onOpenChange(false)}>Done</Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={reset.isPending}
              >
                Cancel
              </Button>
              <Button onClick={() => reset.mutate()} disabled={!check.success || reset.isPending}>
                {reset.isPending && <Spinner />}
                Reset password
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
