import { Check } from "lucide-react";
import Image from "next/image";
import { REQUEST_RULES } from "@/lib/config";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";

interface StepCategoriesProps {
  categories: Category[];
  selected: string[];
  onToggle: (categoryId: string) => void;
  error?: string;
}

/** Step 1: pick one or more active waste categories. */
export function StepCategories({ categories, selected, onToggle, error }: StepCategoriesProps) {
  const full = selected.length >= REQUEST_RULES.maxCategories;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-heading text-xl font-semibold">What do you want to recycle?</h2>
          <p className="text-sm text-muted-foreground">
            Choose every type of waste in this pickup. Prices are per kilogram.
          </p>
        </div>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {selected.length} selected
        </p>
      </div>

      <div
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
        role="group"
        aria-label="Waste categories"
      >
        {categories.map((category) => {
          const on = selected.includes(category._id);
          return (
            <button
              key={category._id}
              type="button"
              role="checkbox"
              aria-checked={on}
              disabled={!on && full}
              onClick={() => onToggle(category._id)}
              className={cn(
                "group relative flex flex-col overflow-hidden rounded-xl border bg-card text-left transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
                on
                  ? "border-primary shadow-sm ring-2 ring-primary/25"
                  : "hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm",
              )}
            >
              <span className="relative block h-28 bg-muted">
                <Image
                  src={category.image}
                  alt=""
                  fill
                  sizes="(min-width: 1280px) 280px, (min-width: 640px) 45vw, 90vw"
                  className="object-cover"
                />
                <span
                  className={cn(
                    "absolute top-2 right-2 grid size-6 place-items-center rounded-full border-2 transition-colors",
                    on
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-white bg-black/20 backdrop-blur-sm",
                  )}
                >
                  {on && <Check className="size-3.5" strokeWidth={3} />}
                </span>
              </span>
              <span className="flex flex-1 flex-col gap-1 p-3">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="font-medium">{category.name}</span>
                  <span className="text-sm font-semibold whitespace-nowrap text-primary">
                    {formatBDT(category.pricePerKg)}/kg
                  </span>
                </span>
                <span className="line-clamp-2 text-xs text-muted-foreground">
                  {category.acceptedExamples.slice(0, 4).join(", ") || category.description}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
