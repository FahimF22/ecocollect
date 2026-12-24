import { Suspense } from "react";
import { AssistantLauncher } from "@/components/assistant/assistant-launcher";
import { DashboardGate } from "@/components/dashboard/dashboard-gate";
import { ShellSkeleton } from "@/components/dashboard/shell/shell-skeleton";

/** Customer area. Admins and operators are sent to their own dashboards. */
export default function CustomerLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <DashboardGate allow={["customer"]} redirectRoles={["admin", "operator"]}>
        {children}
        <AssistantLauncher reserveSpace />
      </DashboardGate>
    </Suspense>
  );
}
