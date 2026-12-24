import { Suspense } from "react";
import { RoleGate } from "@/components/auth/role-gate";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";

/** Operator area. Customers see Access Denied; admins go to the admin dashboard. */
export default function OperatorLayout({ children }: LayoutProps<"/operator">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <RoleGate allow={["operator"]} redirectRoles={["admin"]}>
        {children}
      </RoleGate>
    </Suspense>
  );
}
