"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Send } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { useFieldArray, useForm, type FieldPath } from "react-hook-form";
import { toast } from "sonner";
import { useActiveAreas } from "@/components/forms/area-select";
import { notificationKeys } from "@/components/notifications/notification-bell";
import { PageIntro } from "@/components/dashboard/page-intro";
import { QueryError } from "@/components/dashboard/query-error";
import { profileKey, useProfile } from "@/components/profile/use-profile";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { ApiError, api, errorMessage } from "@/lib/api";
import { REQUEST_RULES } from "@/lib/config";
import { cn } from "@/lib/utils";
import { normalizePhone } from "@/lib/validations/auth";
import type { Category, Profile } from "@/types";
import type { PickupRequest } from "@/types/admin";
import { PickupSummary } from "./pickup-summary";
import { RequestSubmitted } from "./request-submitted";
import {
  PICKUP_FIELDS,
  requestPickupSchema,
  totalWeight,
  type PickupItemInput,
  type RequestPickupInput,
} from "./schema";
import { StepCategories } from "./step-categories";
import { StepDetails } from "./step-details";
import { StepPickup } from "./step-pickup";
import { StepReview } from "./step-review";
import { WizardProgress } from "./wizard-progress";

const newItem = (category: string): PickupItemInput => ({
  category,
  estimatedWeight: "",
  description: "",
  image: null,
});

/** Which step shows the field an API error points at. */
const stepForField = (field: string) => (field.startsWith("items") ? 1 : 2);

interface WizardFormProps {
  categories: Category[];
  profile: Profile;
  initialCategory: string | null;
  onAnother: () => void;
}

function WizardForm({ categories, profile, initialCategory, onAnother }: WizardFormProps) {
  const queryClient = useQueryClient();
  const areas = useActiveAreas();
  const topRef = useRef<HTMLDivElement>(null);
  /** Photos already uploaded, so a retry after an error doesn't upload them again. */
  const uploads = useRef(new Map<File, string>());
  const [step, setStep] = useState(0);
  const [stepError, setStepError] = useState<string | null>(null);
  const [checkTotal, setCheckTotal] = useState(false);
  const [created, setCreated] = useState<PickupRequest | null>(null);

  const categoriesById = useMemo(
    () => new Map(categories.map((category) => [category._id, category])),
    [categories],
  );

  const form = useForm<RequestPickupInput>({
    resolver: zodResolver(requestPickupSchema),
    mode: "onTouched",
    defaultValues: {
      items:
        initialCategory && categoriesById.has(initialCategory) ? [newItem(initialCategory)] : [],
      area: profile.area?.isActive ? profile.area._id : "",
      address: profile.address ?? "",
      preferredDate: "",
      timeSlot: "",
      contactPhone: profile.phone ?? "",
      instructions: "",
    },
  });
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
    keyName: "key",
  });

  const goTo = (next: number) => {
    setStep(next);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const toggle = (categoryId: string) => {
    const index = fields.findIndex((field) => field.category === categoryId);
    if (index >= 0) remove(index);
    else append(newItem(categoryId), { shouldFocus: false });
    setStepError(null);
  };

  const submit = useMutation({
    mutationFn: async (values: RequestPickupInput) => {
      const upload = async (file: File) => {
        const cached = uploads.current.get(file);
        if (cached) return cached;
        const body = new FormData();
        body.append("image", file);
        body.append("purpose", "request-item");
        const { data } = await api<{ url: string }>("/uploads/image", { method: "POST", body });
        uploads.current.set(file, data.url);
        return data.url;
      };

      const items = await Promise.all(
        values.items.map(async (item) => {
          const description = item.description.trim();
          return {
            category: item.category,
            estimatedWeight: Number(item.estimatedWeight),
            ...(description ? { description } : {}),
            ...(item.image ? { image: await upload(item.image) } : {}),
          };
        }),
      );
      const instructions = values.instructions.trim();

      return api<PickupRequest>("/requests", {
        method: "POST",
        body: {
          items,
          pickup: {
            address: values.address.trim(),
            area: values.area,
            preferredDate: values.preferredDate,
            timeSlot: values.timeSlot,
            ...(instructions ? { instructions } : {}),
          },
          contactPhone: normalizePhone(values.contactPhone),
        },
      });
    },
    onSuccess: (res) => {
      setCreated(res.data);
      goTo(4);
      queryClient.invalidateQueries({ queryKey: ["customer"] });
      queryClient.invalidateQueries({ queryKey: profileKey });
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
    onError: (error) => {
      if (!(error instanceof ApiError) || !error.errors?.length) {
        toast.error(errorMessage(error));
        return;
      }
      let target = 3;
      for (const issue of error.errors) {
        const field = issue.field.replace(/^pickup\./, "");
        if (field === "items") {
          setStepError(issue.message);
          target = Math.min(target, 1);
        } else if (
          field.startsWith("items.") ||
          (PICKUP_FIELDS as readonly string[]).includes(field)
        ) {
          form.setError(field as FieldPath<RequestPickupInput>, { message: issue.message });
          target = Math.min(target, stepForField(field));
        }
      }
      if (target < 3) goTo(target);
      toast.error(target < 3 ? "Please fix the highlighted fields" : error.message);
    },
  });

  const next = async () => {
    if (step === 0 && fields.length === 0) {
      setStepError("Choose at least one category");
      return;
    }
    if (step === 1) {
      if (!(await form.trigger("items", { shouldFocus: true }))) return;
      if (totalWeight(form.getValues("items")) < REQUEST_RULES.minTotalWeightKg) {
        setCheckTotal(true);
        return;
      }
    }
    if (step === 2 && !(await form.trigger([...PICKUP_FIELDS], { shouldFocus: true }))) return;
    setStepError(null);
    goTo(step + 1);
  };

  const back = () => {
    setStepError(null);
    goTo(Math.max(0, step - 1));
  };

  if (created && step === 4) {
    return (
      <div ref={topRef} className="scroll-mt-24">
        <WizardProgress step={4} complete />
        <div className="rounded-xl border bg-card p-5 sm:p-8">
          <RequestSubmitted request={created} onAnother={onAnother} />
        </div>
      </div>
    );
  }

  const values = form.getValues();
  const stepClass =
    "animate-in fade-in slide-in-from-right-3 duration-300 motion-reduce:animate-none";

  return (
    <div ref={topRef} className="scroll-mt-24">
      <WizardProgress step={step} />
      <div className="grid gap-6 lg:grid-cols-3">
        <form
          noValidate
          className="min-w-0 rounded-xl border bg-card lg:col-span-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (step === 3) void form.handleSubmit((data) => submit.mutate(data))();
            else void next();
          }}
        >
          <div className="p-5 sm:p-6">
            {/* Steps stay mounted so photo previews and typed values survive Back. */}
            <div hidden={step !== 0} className={stepClass}>
              <StepCategories
                categories={categories}
                selected={fields.map((field) => field.category)}
                onToggle={toggle}
                error={step === 0 ? (stepError ?? undefined) : undefined}
              />
            </div>
            <div hidden={step !== 1} className={stepClass}>
              <StepDetails
                control={form.control}
                items={fields}
                categoriesById={categoriesById}
                onRemove={(index) => remove(index)}
                checkTotal={checkTotal}
                error={step === 1 ? (stepError ?? undefined) : undefined}
              />
            </div>
            <div hidden={step !== 2} className={stepClass}>
              <StepPickup control={form.control} />
            </div>
            {step === 3 && (
              <div className={stepClass}>
                <StepReview
                  values={values}
                  categoriesById={categoriesById}
                  area={areas.data?.find((area) => area._id === values.area)}
                  onEdit={goTo}
                />
              </div>
            )}
          </div>

          <div
            className={cn(
              "flex items-center gap-3 border-t px-5 py-4 sm:px-6",
              step === 0 ? "justify-end" : "justify-between",
            )}
          >
            {step > 0 && (
              <Button type="button" variant="ghost" onClick={back} disabled={submit.isPending}>
                <ArrowLeft />
                Back
              </Button>
            )}
            {step < 3 ? (
              <Button type="submit">
                Continue
                <ArrowRight />
              </Button>
            ) : (
              <Button type="submit" disabled={submit.isPending}>
                {submit.isPending ? <Spinner /> : <Send />}
                {submit.isPending ? "Submitting…" : "Submit request"}
              </Button>
            )}
          </div>
        </form>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <PickupSummary control={form.control} categoriesById={categoriesById} />
        </div>
      </div>
    </div>
  );
}

function WizardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading the request form">
      <Skeleton className="mb-6 h-8 w-full max-w-2xl" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-[28rem] rounded-xl lg:col-span-2" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </div>
  );
}

/** Multi-step pickup request: categories → details → pickup → review → done. */
export function RequestPickupWizard() {
  const searchParams = useSearchParams();
  const [round, setRound] = useState(0);
  const profile = useProfile();
  const categories = useQuery({
    queryKey: ["categories", "active"],
    queryFn: () => api<Category[]>("/categories", { auth: false }).then((res) => res.data),
    staleTime: 60_000,
  });

  const failed = categories.isError ? categories : profile.isError ? profile : null;

  return (
    <>
      <PageIntro
        title="Request a pickup"
        description="Tell us what you are recycling and when to come. It takes about two minutes."
      />
      {failed ? (
        <div className="rounded-xl border bg-card">
          <QueryError error={failed.error} onRetry={() => failed.refetch()} />
        </div>
      ) : !categories.data || !profile.data ? (
        <WizardSkeleton />
      ) : (
        <WizardForm
          key={round}
          categories={categories.data}
          profile={profile.data}
          initialCategory={round === 0 ? searchParams.get("category") : null}
          onAnother={() => setRound((value) => value + 1)}
        />
      )}
    </>
  );
}
