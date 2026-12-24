import { dashboardFor } from "./auth-client";

/**
 * Only follow same-site paths from query strings (e.g. ?callbackUrl=/dashboard),
 * so a crafted link can't send users to another website after they sign in.
 */
export function safeRedirectPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return null;
  }
  return value;
}

const AREA_PREFIX: Record<string, string> = {
  customer: "/dashboard",
  operator: "/operator",
  admin: "/admin",
};
const DASHBOARD_PREFIXES = Object.values(AREA_PREFIX);

const isUnder = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

/**
 * Where to go after signing in: the requested page if this role may open it,
 * otherwise the role's own dashboard.
 */
export function postLoginPath(role: string | null | undefined, requested?: string | null) {
  const path = safeRedirectPath(requested);
  const home = dashboardFor(role);
  if (!path || path === "/login" || path === "/register") return home;

  const inDashboardArea = DASHBOARD_PREFIXES.some((prefix) => isUnder(path, prefix));
  if (!inDashboardArea) return path; // public pages are fine for everyone

  return isUnder(path, AREA_PREFIX[role ?? "customer"] ?? "/dashboard") ? path : home;
}
