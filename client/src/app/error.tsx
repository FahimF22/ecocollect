"use client";

import { Home, RotateCcw, ServerCrash } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { ErrorScreen } from "@/components/errors/error-screen";
import { Button } from "@/components/ui/button";

const digestOf = (error: unknown) =>
  error instanceof Error && "digest" in error && typeof error.digest === "string"
    ? error.digest
    : undefined;

/** The 500 page: an unexpected error while rendering a page. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = digestOf(error);

  return (
    <ErrorScreen
      code="500"
      icon={ServerCrash}
      title="Something went wrong"
      description="We ran into an unexpected problem while loading this page. Please try again. If it keeps happening, come back in a few minutes."
      actions={
        <>
          <Button size="lg" onClick={() => retry()}>
            <RotateCcw />
            Try again
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/">
              <Home />
              Back to home
            </Link>
          </Button>
        </>
      }
      detail={digest && `Error reference: ${digest}`}
    />
  );
}
