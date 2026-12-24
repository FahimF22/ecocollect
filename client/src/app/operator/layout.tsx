import { Suspense } from "react";
import { DashboardGate } from "@/components/dashboard/dashboard-gate";
import { ShellSkeleton } from "@/components/dashboard/shell/shell-skeleton";

/** Operator area. Admins go to their own dashboard; customers see Access Denied. */
export default function OperatorLayout({ children }: LayoutProps<"/operator">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <DashboardGate allow={["operator"]} redirectRoles={["admin"]}>
        {children}
      </DashboardGate>
    </Suspense>
  );
}
