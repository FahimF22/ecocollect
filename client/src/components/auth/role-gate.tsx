import type { ReactNode } from "react";
import type { Role } from "@/lib/auth-client";
import { requireRole } from "@/lib/session";

interface RoleGateProps {
  allow: readonly Role[];
  redirectRoles?: readonly Role[];
  children: ReactNode;
}

/**
 * Renders its children only for the allowed roles (checked on the server).
 * It reads the session, so place it inside a <Suspense> boundary.
 */
export async function RoleGate({ allow, redirectRoles, children }: RoleGateProps) {
  await requireRole(allow, { redirectRoles });
  return children;
}
