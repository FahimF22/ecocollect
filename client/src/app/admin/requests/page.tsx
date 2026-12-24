import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminRequests } from "@/components/admin/requests/admin-requests";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";

export const metadata: Metadata = { title: "Pickup requests" };

export default function AdminRequestsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AdminRequests />
    </Suspense>
  );
}
