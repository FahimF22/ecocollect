import { Home, SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ErrorScreen } from "@/components/errors/error-screen";
import { MyDashboardButton } from "@/components/errors/my-dashboard-button";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

/** Unknown URLs, and records that notFound() could not find. */
export default function NotFound() {
  return (
    <ErrorScreen
      code="404"
      icon={SearchX}
      title="Page not found"
      description="We couldn't find the page you're looking for. It may have moved, or the link may be mistyped."
      actions={
        <>
          <Button asChild size="lg">
            <Link href="/">
              <Home />
              Back to home
            </Link>
          </Button>
          <MyDashboardButton variant="outline" />
        </>
      }
    />
  );
}
