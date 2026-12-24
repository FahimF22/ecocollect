import { Home, LockKeyhole, LogIn } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ErrorScreen } from "@/components/errors/error-screen";
import { SignInButton } from "@/components/errors/sign-in-button";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Sign in required" };

/** Rendered by unauthorized() when a dashboard is opened without a valid session. */
export default function Unauthorized() {
  return (
    <ErrorScreen
      code="401"
      icon={LockKeyhole}
      title="Sign in required"
      description="You need to be signed in to view this page. If you were signed in before, your session has expired."
      actions={
        <>
          <Suspense
            fallback={
              <Button asChild size="lg">
                <Link href="/login">
                  <LogIn />
                  Sign in
                </Link>
              </Button>
            }
          >
            <SignInButton />
          </Suspense>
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
