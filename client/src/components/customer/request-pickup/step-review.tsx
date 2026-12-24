import { Camera, Pencil } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { formatDateOnly } from "@/lib/dates";
import { formatBDT, formatKg } from "@/lib/format";
import type { Area, Category } from "@/types";
import { totalWeight, type RequestPickupInput } from "./schema";

function ReviewSection({
  title,
  onEdit,
  children,
}: {
  title: string;
  onEdit: () => void;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border">
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <h3 className="font-semibold">{title}</h3>
        <Button type="button" variant="ghost" size="sm" onClick={onEdit}>
          <Pencil />
          Edit
        </Button>
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium break-words">{children}</dd>
    </div>
  );
}

interface StepReviewProps {
  values: RequestPickupInput;
  categoriesById: Map<string, Category>;
  area: Area | undefined;
  onEdit: (step: number) => void;
}

/** Step 4: everything at a glance before submitting. */
export function StepReview({ values, categoriesById, area, onEdit }: StepReviewProps) {
  const estimate = values.items.reduce(
    (sum, item) =>
      sum +
      (Number(item.estimatedWeight) || 0) * (categoriesById.get(item.category)?.pricePerKg ?? 0),
    0,
  );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-heading text-xl font-semibold">Check your request</h2>
        <p className="text-sm text-muted-foreground">
          Make sure everything is right. You can cancel later, until the waste is collected.
        </p>
      </div>

      <ReviewSection title="Waste" onEdit={() => onEdit(1)}>
        <ul className="divide-y">
          {values.items.map((item) => {
            const category = categoriesById.get(item.category);
            if (!category) return null;
            const weight = Number(item.estimatedWeight) || 0;
            return (
              <li key={item.category} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <div className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-muted">
                  <Image src={category.image} alt="" fill sizes="40px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <p className="font-medium">{category.name}</p>
                    <p className="font-semibold tabular-nums">
                      {formatBDT(weight * category.pricePerKg)}
                    </p>
                  </div>
                  <p className="text-sm text-muted-foreground tabular-nums">
                    {formatKg(weight)} × {formatBDT(category.pricePerKg)}/kg
                  </p>
                  {item.description.trim() && <p className="text-sm">{item.description.trim()}</p>}
                  {item.image && (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-primary">
                      <Camera className="size-3.5" />
                      Photo attached
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </ReviewSection>

      <ReviewSection title="Pickup" onEdit={() => onEdit(2)}>
        <dl className="grid gap-4 sm:grid-cols-2">
          <Detail label="Address">
            {values.address.trim()}
            {area && (
              <span className="block font-normal text-muted-foreground">
                {area.name}, {area.city}
              </span>
            )}
          </Detail>
          <Detail label="Preferred time">
            {values.preferredDate ? formatDateOnly(values.preferredDate) : "—"} · {values.timeSlot}
          </Detail>
          <Detail label="Contact phone">{values.contactPhone}</Detail>
          {values.instructions.trim() && (
            <Detail label="Instructions">{values.instructions.trim()}</Detail>
          )}
        </dl>
      </ReviewSection>

      <div className="rounded-xl bg-primary/5 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-medium">Estimated fee for {formatKg(totalWeight(values.items))}</p>
          <p className="font-heading text-2xl font-bold tabular-nums">{formatBDT(estimate)}</p>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          You pay after collection. The final fee uses the weight measured at pickup and the prices
          shown here, so later price changes do not affect you.
        </p>
      </div>
    </div>
  );
}
