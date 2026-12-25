import "server-only";
import { headers } from "next/headers";
import { forbidden, redirect, unauthorized } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";
import { dashboardFor, type Role } from "./auth-client";
import { connectMongo } from "./db";

/**
 * Read the Better Auth session for the current request (deduplicated per render).
 * It reads request headers, so call it inside a <Suspense> boundary.
 */
export const getSession = cache(async () => {
  const requestHeaders = await headers(); // first, so prerendering stops before any database call
  await connectMongo(); // recovers a client whose first connection failed (see connectMongo)
  return auth.api.getSession({ headers: requestHeaders });
});

interface RequireRoleOptions {
  /** Roles that are sent to their own dashboard instead of seeing Access Denied. */
  redirectRoles?: readonly Role[];
}

/**
 * Server-side guard for dashboard areas:
 * - no session → the Unauthorized page (401). Visitors without a session cookie
 *   never get here: proxy.ts sends them to /login first, so this is a session that
 *   expired or was revoked.
 * - deactivated account → /login with a message
 * - role in `redirectRoles` → that role's own dashboard
 * - any other role → the Access Denied page (403)
 */
export async function requireRole(allowed: readonly Role[], options: RequireRoleOptions = {}) {
  const session = await getSession();

  if (!session) unauthorized();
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
