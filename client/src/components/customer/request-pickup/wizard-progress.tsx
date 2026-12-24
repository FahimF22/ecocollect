import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const WIZARD_STEPS = ["Categories", "Waste details", "Pickup", "Review", "Done"] as const;

/** Where the customer is in the request flow. */
export function WizardProgress({ step, complete }: { step: number; complete?: boolean }) {
  const percent = complete ? 100 : ((step + 1) / WIZARD_STEPS.length) * 100;
  return (
    <nav aria-label="Request progress" className="mb-6">
      <div className="sm:hidden">
        <p className="mb-2 text-sm">
          {complete ? (
            <span className="font-semibold">Request submitted</span>
          ) : (
            <>
              <span className="font-semibold">
                Step {step + 1} of {WIZARD_STEPS.length}
              </span>
              <span className="text-muted-foreground"> · {WIZARD_STEPS[step]}</span>
            </>
          )}
        </p>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-500"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <ol className="hidden items-center sm:flex">
        {WIZARD_STEPS.map((label, index) => {
          const done = complete || index < step;
          const current = !complete && index === step;
          return (
            <li
              key={label}
              className={cn("flex items-center", index < WIZARD_STEPS.length - 1 && "flex-1")}
              aria-current={current ? "step" : undefined}
            >
              <span className="flex items-center gap-2">
                <span
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-full border-2 text-sm font-semibold transition-colors",
                    done && "border-primary bg-primary text-primary-foreground",
                    current && "border-primary bg-primary/10 text-primary",
                    !done && !current && "border-border text-muted-foreground",
                  )}
                >
                  {done ? <Check className="size-4" /> : index + 1}
                </span>
                <span
                  className={cn(
                    "text-sm whitespace-nowrap",
                    current ? "font-semibold" : "text-muted-foreground",
                  )}
                >
                  {label}
                </span>
              </span>
              {index < WIZARD_STEPS.length - 1 && (
                <span
                  className={cn(
                    "mx-3 h-0.5 flex-1 rounded-full transition-colors",
                    done ? "bg-primary" : "bg-border",
                  )}
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
