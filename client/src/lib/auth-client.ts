import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields, jwtClient } from "better-auth/client/plugins";
import type { auth } from "./auth";

/** Browser-side Better Auth client (same origin, so no baseURL is needed). */
export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<typeof auth>(), jwtClient()],
});

export const { signIn, signUp, signOut, useSession } = authClient;

export type Role = "admin" | "operator" | "customer";

/** Where each role lands after signing in, and what the "Dashboard" link opens. */
export const DASHBOARD_HOME: Record<Role, string> = {
  admin: "/admin/dashboard",
  operator: "/operator/dashboard",
  customer: "/dashboard",
};

export const dashboardFor = (role: string | null | undefined) =>
  DASHBOARD_HOME[(role as Role) ?? "customer"] ?? DASHBOARD_HOME.customer;

const PROFILE_PATH: Record<Role, string> = {
  admin: "/admin/profile",
  operator: "/operator/profile",
  customer: "/dashboard/profile",
};

export const profileFor = (role: string | null | undefined) =>
  PROFILE_PATH[(role as Role) ?? "customer"] ?? PROFILE_PATH.customer;
