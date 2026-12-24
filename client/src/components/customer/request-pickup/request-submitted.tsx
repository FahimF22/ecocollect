import { ArrowRight, CheckCircle2, LayoutDashboard, Plus } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { PaymentStatusBadge, RequestStatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { formatBDT } from "@/lib/format";
import type { PickupRequest } from "@/types/admin";

const NEXT_STEPS = [
  "An admin reviews your request and assigns an operator.",
  "The operator confirms the pickup date and time.",
  "Your waste is collected and weighed, then you pay the final fee online.",
  "We sort it at a recycling center and show you how much was recycled.",
];

/** Step 5: the request was created. */
export function RequestSubmitted({
  request,
  onAnother,
}: {
  request: PickupRequest;
  onAnother: () => void;
}) {
  const reduce = useReducedMotion();
  return (
    <div className="mx-auto max-w-xl py-4 text-center">
      <motion.div
        initial={reduce ? false : { scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className="mx-auto mb-5 grid size-16 place-items-center rounded-full bg-primary/10 text-primary"
      >
        <CheckCircle2 className="size-9" />
      </motion.div>
      <h2 className="font-heading text-2xl font-bold">Pickup requested</h2>
      <p className="mt-1 text-muted-foreground">
        Keep this number to track your request. We will notify you at every step.
      </p>

      <div className="mt-6 rounded-xl border bg-muted/40 p-5">
        <p className="text-xs tracking-wide text-muted-foreground uppercase">Request number</p>
        <p className="mt-1 font-mono text-3xl font-bold tracking-tight">{request.requestNo}</p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <RequestStatusBadge status={request.status} />
          <PaymentStatusBadge status={request.paymentStatus} />
          <span className="text-sm text-muted-foreground">
            Estimated {formatBDT(request.estimatedFee)}
          </span>
        </div>
      </div>

      <ol className="mt-6 space-y-3 text-left">
        {NEXT_STEPS.map((text, index) => (
          <li key={text} className="flex gap-3 text-sm">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
              {index + 1}
            </span>
            <span className="pt-0.5">{text}</span>
          </li>
        ))}
      </ol>

      <div className="mt-8 flex flex-col justify-center gap-2 sm:flex-row">
        <Button asChild>
          <Link href={`/dashboard/requests/${request._id}`}>
            View request
            <ArrowRight />
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/dashboard">
            <LayoutDashboard />
            Dashboard
          </Link>
        </Button>
        <Button variant="ghost" onClick={onAnother}>
          <Plus />
          Request another
        </Button>
      </div>
    </div>
  );
}
