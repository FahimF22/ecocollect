import type { Metadata } from "next";
import { Suspense } from "react";
import { CentersManager } from "@/components/admin/centers/centers-manager";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";

export const metadata: Metadata = { title: "Recycling centers" };

export default function AdminRecyclingCentersPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <CentersManager />
    </Suspense>
  );
}
