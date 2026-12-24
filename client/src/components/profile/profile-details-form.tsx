"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { AreaSelect, NO_AREA } from "@/components/forms/area-select";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { showFormError } from "@/lib/forms";
import { nameSchema, normalizePhone, phoneSchema } from "@/lib/validations/auth";
import type { Profile } from "@/types";
import { profileKey } from "./use-profile";

const profileSchema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  address: z.string().trim().max(250, "Address must be at most 250 characters"),
  area: z.string(),
});

type ProfileInput = z.input<typeof profileSchema>;

const toValues = (profile: Profile): ProfileInput => ({
  name: profile.name,
  phone: profile.phone ?? "",
  address: profile.address ?? "",
  area: profile.area?.isActive ? profile.area._id : NO_AREA,
});

/** Name and phone for everyone; customers also keep a default pickup address. */
export function ProfileDetailsForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isCustomer = profile.role === "customer";
  const form = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: toValues(profile),
  });

  const save = useMutation({
    mutationFn: (values: ProfileInput) =>
      api<Profile>("/users/me", {
        method: "PATCH",
        body: {
          name: values.name.trim(),
          phone: normalizePhone(values.phone),
          ...(isCustomer && {
            address: values.address.trim(),
            area: values.area === NO_AREA ? null : values.area,
          }),
        },
      }),
    onSuccess: (res) => {
      queryClient.setQueryData(profileKey, res.data);
      form.reset(toValues(res.data));
      toast.success("Profile updated");
      router.refresh(); // the header shows the name from the server session
    },
    onError: (error) => showFormError(error, form.setError, ["name", "phone", "address", "area"]),
  });

  return (
    <form onSubmit={form.handleSubmit((values) => save.mutate(values))} noValidate>
      <FieldGroup className="gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField control={form.control} name="name" label="Full name">
            {(field) => <Input {...field} autoComplete="name" />}
          </FormField>
          <FormField
            control={form.control}
            name="phone"
            label="Phone"
            description={isCustomer ? "Operators call this number on pickup day" : undefined}
          >
            {(field) => (
              <Input {...field} type="tel" autoComplete="tel" placeholder="01712345678" />
            )}
          </FormField>
        </div>

        <Field>
          <FieldLabel htmlFor="profile-email">Email</FieldLabel>
          <Input id="profile-email" value={profile.email} disabled readOnly />
          <FieldDescription>
            Your email is your sign-in and cannot be changed here.
          </FieldDescription>
        </Field>

        {isCustomer && (
          <>
            <FormField
              control={form.control}
              name="area"
              label="Default service area"
              description="Filled in for you when you request a pickup"
            >
              {({ value, onChange, id, "aria-invalid": invalid }) => (
                <AreaSelect
                  id={id}
                  value={value}
                  onChange={onChange}
                  invalid={invalid}
                  emptyLabel="No default area"
                />
              )}
            </FormField>
            <FormField control={form.control} name="address" label="Default pickup address">
              {(field) => (
                <Textarea
                  {...field}
                  rows={3}
                  autoComplete="street-address"
                  placeholder="House, road, block or landmark"
                />
              )}
            </FormField>
          </>
        )}

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => form.reset(toValues(profile))}
            disabled={!form.formState.isDirty || save.isPending}
          >
            Discard
          </Button>
          <Button type="submit" disabled={!form.formState.isDirty || save.isPending}>
            {save.isPending && <Spinner />}
            Save changes
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
