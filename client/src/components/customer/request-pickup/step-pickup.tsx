import { Clock } from "lucide-react";
import type { Control } from "react-hook-form";
import { AreaSelect } from "@/components/forms/area-select";
import { FormField } from "@/components/forms/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { REQUEST_RULES, TIME_SLOTS } from "@/lib/config";
import { dhakaDateFromToday } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { RequestPickupInput } from "./schema";

/** Step 3: where and when to collect, and how to reach the customer. */
export function StepPickup({ control }: { control: Control<RequestPickupInput> }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-heading text-xl font-semibold">Where and when?</h2>
        <p className="text-sm text-muted-foreground">
          Pick a day and a two-hour window. The operator confirms the final schedule.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField control={control} name="area" label="Service area">
          {({ value, onChange, id, "aria-invalid": invalid }) => (
            <AreaSelect
              id={id}
              value={value}
              onChange={onChange}
              invalid={invalid}
              emptyLabel={null}
            />
          )}
        </FormField>
        <FormField
          control={control}
          name="contactPhone"
          label="Contact phone"
          description="The operator calls this number on pickup day"
        >
          {(field) => <Input {...field} type="tel" autoComplete="tel" placeholder="01712345678" />}
        </FormField>
      </div>

      <FormField control={control} name="address" label="Pickup address">
        {(field) => (
          <Textarea
            {...field}
            rows={2}
            autoComplete="street-address"
            placeholder="House, road, block or a landmark nearby"
          />
        )}
      </FormField>

      <FormField
        control={control}
        name="preferredDate"
        label="Preferred date"
        description={`From tomorrow up to ${REQUEST_RULES.maxDaysAhead} days ahead`}
      >
        {(field) => (
          <Input
            {...field}
            type="date"
            min={dhakaDateFromToday(REQUEST_RULES.minDaysAhead)}
            max={dhakaDateFromToday(REQUEST_RULES.maxDaysAhead)}
            className="max-w-56"
          />
        )}
      </FormField>

      <FormField control={control} name="timeSlot" label="Time slot">
        {({ value, onChange, onBlur, id, "aria-invalid": invalid }) => (
          <div
            id={id}
            role="radiogroup"
            aria-invalid={invalid}
            className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5"
          >
            {TIME_SLOTS.map((slot) => {
              const on = value === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => onChange(slot)}
                  onBlur={onBlur}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2.5 text-sm font-medium tabular-nums transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    on
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-card hover:border-primary/40 hover:bg-secondary/40",
                    invalid && !on && "border-destructive/50",
                  )}
                >
                  <Clock className="size-3.5 opacity-70" />
                  {slot}
                </button>
              );
            })}
          </div>
        )}
      </FormField>

      <FormField control={control} name="instructions" label="Instructions (optional)">
        {(field) => (
          <Textarea
            {...field}
            rows={2}
            placeholder="e.g. Ring the bell at the gate, the bags are in the garage"
          />
        )}
      </FormField>
    </div>
  );
}
