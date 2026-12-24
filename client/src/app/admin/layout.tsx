import { Suspense } from "react";
import { DashboardGate } from "@/components/dashboard/dashboard-gate";
import { ShellSkeleton } from "@/components/dashboard/shell/shell-skeleton";

/** Admin area. Customers and operators see Access Denied. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <DashboardGate allow={["admin"]}>{children}</DashboardGate>
    </Suspense>
  );
}
