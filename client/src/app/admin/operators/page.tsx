import type { Metadata } from "next";
import { Suspense } from "react";
import { OperatorsManager } from "@/components/admin/operators/operators-manager";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";

export const metadata: Metadata = { title: "Operators" };

export default function AdminOperatorsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <OperatorsManager />
    </Suspense>
  );
}
