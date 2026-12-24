import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { OperatorRequests } from "@/components/operator/operator-requests";

export const metadata: Metadata = { title: "Assigned requests" };

export default function OperatorRequestsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <OperatorRequests />
    </Suspense>
  );
}
