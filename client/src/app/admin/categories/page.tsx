import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoriesManager } from "@/components/admin/categories/categories-manager";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";

export const metadata: Metadata = { title: "Waste categories" };

export default function AdminCategoriesPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <CategoriesManager />
    </Suspense>
  );
}
