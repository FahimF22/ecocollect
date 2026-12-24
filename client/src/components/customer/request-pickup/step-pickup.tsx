import type { Control } from "react-hook-form";
import { AreaSelect } from "@/components/forms/area-select";
import { FormField } from "@/components/forms/form-field";
import { TimeSlotPicker } from "@/components/forms/time-slot-picker";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { REQUEST_RULES } from "@/lib/config";
import { dhakaDateFromToday } from "@/lib/dates";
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
          <TimeSlotPicker
            id={id}
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            invalid={invalid}
          />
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
