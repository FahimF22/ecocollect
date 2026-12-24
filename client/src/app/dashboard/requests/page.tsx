import type { Metadata } from "next";
import { Suspense } from "react";
import { MyRequests } from "@/components/customer/my-requests";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";

export const metadata: Metadata = { title: "My requests" };

export default function MyRequestsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <MyRequests />
    </Suspense>
  );
}
