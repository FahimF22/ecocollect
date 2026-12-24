import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { RecyclingManager } from "@/components/operator/recycling-manager";

export const metadata: Metadata = { title: "Recycling" };

export default function OperatorRecyclingPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <RecyclingManager />
    </Suspense>
  );
}
