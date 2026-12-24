import { Suspense } from "react";
import { RoleGate } from "@/components/auth/role-gate";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";

/** Customer area. Admins and operators are sent to their own dashboards. */
export default function CustomerLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <RoleGate allow={["customer"]} redirectRoles={["admin", "operator"]}>
        {children}
      </RoleGate>
    </Suspense>
  );
}
