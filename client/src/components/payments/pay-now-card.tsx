"use client";

import { useMutation } from "@tanstack/react-query";
import { CreditCard, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { api, errorMessage } from "@/lib/api";
import { formatBDT, formatKg } from "@/lib/format";
import type { CheckoutStart, PickupRequest } from "@/types/admin";
import { TEST_CARD_HINT } from "./payment-format";

/**
 * Shown on a request that is awaiting payment. The amount comes from the server;
 * the button only asks the API for a Stripe Checkout page and goes there.
 */
export function PayNowCard({ request }: { request: PickupRequest }) {
  const [redirecting, setRedirecting] = useState(false);

  // Coming back from Stripe with the browser's back button restores this page as it was.
  useEffect(() => {
    const reset = (event: PageTransitionEvent) => event.persisted && setRedirecting(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  const checkout = useMutation({
    mutationFn: () =>
      api<CheckoutStart>("/payments/checkout", {
        method: "POST",
        body: { requestId: request._id },
      }),
    onSuccess: (res) => {
      setRedirecting(true);
      window.location.assign(res.data.url);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const lastAttempt = request.payments?.[0];
  const lastFailed = request.paymentStatus === "FAILED" && lastAttempt?.status === "FAILED";
  const busy = checkout.isPending || redirecting;

  return (
    <section
      aria-labelledby="pay-now-title"
      className="rounded-xl border border-primary/30 bg-primary/5 p-5 sm:p-6"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p id="pay-now-title" className="text-sm font-semibold text-primary">
            Payment due
          </p>
          <p className="font-heading text-3xl font-bold tracking-tight tabular-nums">
            {formatBDT(request.finalFee)}
          </p>
          <p className="text-sm text-muted-foreground">
            Final fee for the {formatKg(request.totalActualWeight)} weighed at pickup.
          </p>
        </div>
        <Button size="lg" onClick={() => checkout.mutate()} disabled={busy}>
          {busy ? <Spinner /> : <CreditCard />}
          {redirecting ? "Opening secure checkout…" : `Pay ${formatBDT(request.finalFee)}`}
        </Button>
      </div>

      {lastFailed && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          Your last payment did not go through
          {lastAttempt?.failureReason ? `: ${lastAttempt.failureReason}` : "."} Nothing was charged.
          Please try again.
        </p>
      )}

      <div className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="mt-px size-4 shrink-0 text-primary" />
        <p>
          You will pay on Stripe&apos;s secure checkout page. We mark your request as paid only
          after Stripe confirms the payment. {TEST_CARD_HINT}
        </p>
      </div>
    </section>
  );
}
