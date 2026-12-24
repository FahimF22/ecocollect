import { X } from "lucide-react";
import Image from "next/image";
import { useWatch, type Control } from "react-hook-form";
import { FormField } from "@/components/forms/form-field";
import { ImagePicker } from "@/components/forms/image-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { REQUEST_RULES } from "@/lib/config";
import { formatBDT, formatKg } from "@/lib/format";
import type { Category } from "@/types";
import { totalWeight, type RequestPickupInput } from "./schema";

function Subtotal({
  control,
  index,
  price,
}: {
  control: Control<RequestPickupInput>;
  index: number;
  price: number;
}) {
  const weight = Number(useWatch({ control, name: `items.${index}.estimatedWeight` })) || 0;
  return (
    <p className="text-sm text-muted-foreground tabular-nums">
      ≈ <span className="font-semibold text-foreground">{formatBDT(weight * price)}</span>
    </p>
  );
}

/** Live check of the minimum total weight, shown once the customer tried to continue. */
function TotalWeightCheck({ control }: { control: Control<RequestPickupInput> }) {
  const items = useWatch({ control, name: "items" }) ?? [];
  const weight = totalWeight(items);
  if (weight >= REQUEST_RULES.minTotalWeightKg) return null;
  return (
    <p role="alert" className="text-sm font-medium text-destructive">
      The whole pickup must be at least {formatKg(REQUEST_RULES.minTotalWeightKg)}. You have{" "}
      {formatKg(weight)} so far.
    </p>
  );
}

interface StepDetailsProps {
  control: Control<RequestPickupInput>;
  items: { key: string; category: string }[];
  categoriesById: Map<string, Category>;
  onRemove: (index: number) => void;
  /** Show the minimum-weight message (after a failed Continue). */
  checkTotal: boolean;
  /** A list-level error from the API. */
  error?: string;
}

/** Step 2: estimated weight, plus an optional note and photo, for each category. */
export function StepDetails({
  control,
  items,
  categoriesById,
  onRemove,
  checkTotal,
  error,
}: StepDetailsProps) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-heading text-xl font-semibold">Tell us about your waste</h2>
        <p className="text-sm text-muted-foreground">
          A rough weight is fine: the operator weighs everything at pickup. The whole pickup must be
          at least {REQUEST_RULES.minTotalWeightKg} kg.
        </p>
      </div>

      <ul className="space-y-4">
        {items.map((item, index) => {
          const category = categoriesById.get(item.category);
          if (!category) return null;
          return (
            <li key={item.key} className="rounded-xl border bg-muted/20 p-4">
              <div className="mb-4 flex items-center gap-3">
                <div className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-muted">
                  <Image src={category.image} alt="" fill sizes="44px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{category.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatBDT(category.pricePerKg)} per kg
                  </p>
                </div>
                <Subtotal control={control} index={index} price={category.pricePerKg} />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onRemove(index)}
                  aria-label={`Remove ${category.name}`}
                  disabled={items.length === 1}
                >
                  <X />
                </Button>
              </div>

              <div className="grid gap-4 md:grid-cols-[1fr_10rem]">
                <div className="space-y-4">
                  <FormField
                    control={control}
                    name={`items.${index}.estimatedWeight`}
                    label="Estimated weight"
                  >
                    {(field) => (
                      <div className="relative max-w-48">
                        <Input
                          {...field}
                          inputMode="decimal"
                          placeholder="e.g. 3.5"
                          className="pr-10"
                        />
                        <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-sm text-muted-foreground">
                          kg
                        </span>
                      </div>
                    )}
                  </FormField>
                  <FormField
                    control={control}
                    name={`items.${index}.description`}
                    label="Description (optional)"
                  >
                    {(field) => (
                      <Textarea
                        {...field}
                        rows={3}
                        placeholder={`What is in it? e.g. ${category.acceptedExamples.slice(0, 2).join(", ") || "condition, packaging"}`}
                      />
                    )}
                  </FormField>
                </div>
                <FormField control={control} name={`items.${index}.image`} label="Photo (optional)">
                  {({ value, onChange, id, "aria-invalid": invalid }) => (
                    <ImagePicker
                      id={id}
                      value={value}
                      onChange={onChange}
                      invalid={invalid}
                      aspect="square"
                    />
                  )}
                </FormField>
              </div>
            </li>
          );
        })}
      </ul>

      {checkTotal && <TotalWeightCheck control={control} />}
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
