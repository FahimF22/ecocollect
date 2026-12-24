import { Clock } from "lucide-react";
import { TIME_SLOTS } from "@/lib/config";
import { cn } from "@/lib/utils";

interface TimeSlotPickerProps {
  id?: string;
  value: string;
  onChange: (slot: string) => void;
  onBlur?: () => void;
  invalid?: boolean;
  className?: string;
}

/** The two-hour pickup windows as a row of radio buttons. */
export function TimeSlotPicker({
  id,
  value,
  onChange,
  onBlur,
  invalid,
  className,
}: TimeSlotPickerProps) {
  return (
    <div
      id={id}
      role="radiogroup"
      aria-invalid={invalid}
      className={cn("grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5", className)}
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
  );
}
