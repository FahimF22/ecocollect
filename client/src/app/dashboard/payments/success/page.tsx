import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentResult } from "@/components/payments/payment-result";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Payment status" };

export default function PaymentSuccessPage() {
  return (
    <div className="py-4 sm:py-10">
      <Suspense fallback={<Skeleton className="mx-auto h-72 w-full max-w-lg rounded-2xl" />}>
        <PaymentResult />
      </Suspense>
    </div>
  );
}
