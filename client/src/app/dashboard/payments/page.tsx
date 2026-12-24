import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { PaymentsList } from "@/components/payments/payments-list";

export const metadata: Metadata = { title: "Payments" };

export default function CustomerPaymentsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <PaymentsList scope="customer" />
    </Suspense>
  );
}
