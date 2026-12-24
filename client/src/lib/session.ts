import "server-only";
import { headers } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";
import { dashboardFor, type Role } from "./auth-client";

/**
 * Read the Better Auth session for the current request (deduplicated per render).
 * It reads request headers, so call it inside a <Suspense> boundary.
 */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

interface RequireRoleOptions {
  /** Roles that are sent to their own dashboard instead of seeing Access Denied. */
  redirectRoles?: readonly Role[];
}

/**
 * Server-side guard for dashboard areas:
 * - no session → /login
 * - deactivated account → /login with a message
 * - role in `redirectRoles` → that role's own dashboard
 * - any other role → the Access Denied page (403)
 */
export async function requireRole(allowed: readonly Role[], options: RequireRoleOptions = {}) {
  const session = await getSession();

  if (!session) redirect("/login");
  if (session.user.isActive === false) redirect("/login?error=account_deactivated");

  const role = (session.user.role ?? "customer") as Role;
  if (!allowed.includes(role)) {
    if (options.redirectRoles?.includes(role)) redirect(dashboardFor(role));
    forbidden();
  }

  return { ...session, role };
}

/** Send a signed-in user to the dashboard that matches their role. */
export async function redirectToDashboard(): Promise<never> {
  const session = await getSession();
  redirect(session ? dashboardFor(session.user.role) : "/login");
}
