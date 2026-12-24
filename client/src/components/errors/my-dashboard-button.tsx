"use client";

import { LayoutDashboard, LogIn } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { dashboardFor, useSession } from "@/lib/auth-client";

/** Links to the signed-in user's own dashboard (or the login page). */
export function MyDashboardButton({ variant }: { variant?: "default" | "outline" }) {
  const { data: session, isPending } = useSession();
  const href = session ? dashboardFor(session.user.role) : "/login";

  return (
    <Button asChild size="lg" variant={variant} disabled={isPending}>
      <Link href={href}>
        {session || isPending ? <LayoutDashboard /> : <LogIn />}
        {session || isPending ? "Go to my dashboard" : "Sign in"}
      </Link>
    </Button>
  );
}
