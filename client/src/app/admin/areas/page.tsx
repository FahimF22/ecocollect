import type { Metadata } from "next";
import { Suspense } from "react";
import { AreasManager } from "@/components/admin/areas/areas-manager";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";

export const metadata: Metadata = { title: "Service areas" };

export default function AdminAreasPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AreasManager />
    </Suspense>
  );
}
