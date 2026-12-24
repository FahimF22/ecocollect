import type { Metadata } from "next";
import { Suspense } from "react";
import { RequestPickupWizard } from "@/components/customer/request-pickup/request-pickup-wizard";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";

export const metadata: Metadata = { title: "Request a pickup" };

export default function RequestPickupPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <RequestPickupWizard />
    </Suspense>
  );
}
