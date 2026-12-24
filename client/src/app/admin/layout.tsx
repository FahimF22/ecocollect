import { Suspense } from "react";
import { RoleGate } from "@/components/auth/role-gate";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";

/** Admin area. Customers and operators see Access Denied. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <RoleGate allow={["admin"]}>{children}</RoleGate>
    </Suspense>
  );
}
