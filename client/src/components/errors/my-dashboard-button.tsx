"use client";

import { LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { dashboardFor, useSession } from "@/lib/auth-client";

/** Links to the signed-in user's own dashboard (or the login page). */
export function MyDashboardButton() {
  const { data: session, isPending } = useSession();
  const href = session ? dashboardFor(session.user.role) : "/login";

  return (
    <Button asChild size="lg" disabled={isPending}>
      <Link href={href}>
        <LayoutDashboard />
        {session || isPending ? "Go to my dashboard" : "Sign in"}
      </Link>
    </Button>
  );
}
