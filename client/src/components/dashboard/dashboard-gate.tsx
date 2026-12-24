import type { ReactNode } from "react";
import type { Role } from "@/lib/auth-client";
import { requireRole } from "@/lib/session";
import { DashboardShell } from "./shell/dashboard-shell";

interface DashboardGateProps {
  allow: readonly Role[];
  /** Roles sent to their own dashboard instead of seeing Access Denied. */
  redirectRoles?: readonly Role[];
  children: ReactNode;
}

/**
 * Checks the session on the server, then renders the dashboard frame for the
 * signed-in user's role. It reads the session, so render it inside <Suspense>.
 */
export async function DashboardGate({ allow, redirectRoles, children }: DashboardGateProps) {
  const { user, role } = await requireRole(allow, { redirectRoles });

  return (
    <DashboardShell user={{ name: user.name, email: user.email, image: user.image, role }}>
      {children}
    </DashboardShell>
  );
}
