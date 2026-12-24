import { Home, ShieldX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ErrorScreen } from "@/components/errors/error-screen";
import { MyDashboardButton } from "@/components/errors/my-dashboard-button";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Access denied" };

/** Rendered by forbidden() when a signed-in user opens another role's area. */
export default function Forbidden() {
  return (
    <ErrorScreen
      code="403"
      icon={ShieldX}
      title="Access denied"
      description="Your account doesn't have permission to open this page. Each role has its own dashboard."
      actions={
        <>
          <MyDashboardButton />
          <Button asChild size="lg" variant="outline">
            <Link href="/">
              <Home />
              Back to home
            </Link>
          </Button>
        </>
      }
    />
  );
}
