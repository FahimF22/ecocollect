import { Scale } from "lucide-react";
import { useWatch, type Control } from "react-hook-form";
import { REQUEST_RULES } from "@/lib/config";
import { formatBDT, formatKg } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";
import { totalWeight, type RequestPickupInput } from "./schema";

/** Running estimate beside the form: chosen categories, weights and fee. */
export function PickupSummary({
  control,
  categoriesById,
}: {
  control: Control<RequestPickupInput>;
  categoriesById: Map<string, Category>;
}) {
  const items = useWatch({ control, name: "items" }) ?? [];
  const weight = totalWeight(items);
  const fee = items.reduce(
    (sum, item) =>
      sum +
      (Number(item.estimatedWeight) || 0) * (categoriesById.get(item.category)?.pricePerKg ?? 0),
    0,
  );
  const min = REQUEST_RULES.minTotalWeightKg;
  const enough = weight >= min;

  return (
    <aside className="rounded-xl border bg-card" aria-label="Request summary">
      <div className="border-b px-5 py-4">
        <h2 className="font-heading text-lg font-semibold">Your pickup</h2>
        <p className="text-sm text-muted-foreground">Estimate based on your weights</p>
      </div>
      <div className="space-y-4 p-5">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No categories chosen yet.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {items.map((item) => {
              const category = categoriesById.get(item.category);
              const kg = Number(item.estimatedWeight) || 0;
              return (
                <li key={item.category} className="flex justify-between gap-3">
                  <span className="min-w-0 truncate">
                    {category?.name}
                    <span className="text-muted-foreground"> · {kg ? formatKg(kg) : "— kg"}</span>
                  </span>
                  <span className="font-medium tabular-nums">
                    {formatBDT(kg * (category?.pricePerKg ?? 0))}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-sm">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Scale className="size-4" />
              Total weight
            </span>
            <span
              className={cn(
                "font-medium tabular-nums",
                !enough && items.length > 0 && "text-amber-700",
              )}
            >
              {formatKg(weight)}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full transition-[width]",
                enough ? "bg-primary" : "bg-amber-500",
              )}
              style={{ width: `${Math.min(100, (weight / min) * 100)}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {enough ? "Meets the minimum for a pickup" : `Minimum ${formatKg(min)} per pickup`}
          </p>
        </div>

        <div className="flex items-baseline justify-between border-t pt-4">
          <span className="font-medium">Estimated fee</span>
          <span className="font-heading text-2xl font-bold tabular-nums">{formatBDT(fee)}</span>
        </div>
      </div>
    </aside>
  );
}
