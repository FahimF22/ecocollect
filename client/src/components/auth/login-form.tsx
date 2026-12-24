"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { GoogleButton } from "@/components/auth/google-button";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel, FieldSeparator } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { clearApiToken } from "@/lib/api";
import { signIn, useSession } from "@/lib/auth-client";
import { postLoginPath } from "@/lib/redirect";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";

/** Messages for ?error=... set by the dashboard guard or Google sign-in. */
const ERROR_MESSAGES: Record<string, string> = {
  account_deactivated: "Your account has been deactivated. Please contact support.",
  unable_to_create_session: "Your account has been deactivated. Please contact support.",
  access_denied: "Google sign-in was cancelled.",
};

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");
  const { data: session, isPending } = useSession();

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  // Show errors passed back in the URL once.
  const errorCode = searchParams.get("error");
  useEffect(() => {
    if (errorCode) toast.error(ERROR_MESSAGES[errorCode] ?? "Sign-in failed. Please try again.");
  }, [errorCode]);

  // Already signed in? Go straight to the right dashboard.
  useEffect(() => {
    if (!isPending && session) router.replace(postLoginPath(session.user.role, callbackUrl));
  }, [isPending, session, callbackUrl, router]);

  const onSubmit = form.handleSubmit(async (values) => {
    const { data, error } = await signIn.email({
      email: values.email.trim(),
      password: values.password,
    });

    if (error) {
      toast.error(error.message ?? "Invalid email or password");
      return;
    }

    clearApiToken();
    toast.success(`Welcome back, ${data.user.name.split(" ")[0]}!`);
    router.replace(postLoginPath(data.user.role, callbackUrl));
  });

  const submitting = form.formState.isSubmitting;

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Welcome back</h1>
        <p className="text-muted-foreground">Sign in to manage your pickups and payments.</p>
      </div>

      <form onSubmit={onSubmit} noValidate>
        <FieldGroup>
          <Controller
            name="email"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  {...field}
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />

          <Controller
            name="password"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <PasswordInput
                  {...field}
                  id="password"
                  autoComplete="current-password"
                  placeholder="Your password"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />

          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting && <Spinner />}
            {submitting ? "Signing in…" : "Sign in"}
          </Button>

          <FieldSeparator>or</FieldSeparator>

          <GoogleButton next={callbackUrl ?? undefined} />
        </FieldGroup>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        New to EcoCollect?{" "}
        <Link href="/register" className="font-medium text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
