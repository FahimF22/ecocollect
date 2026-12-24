"use client";

import { Home, RotateCcw, ServerCrash } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { ErrorScreen } from "@/components/errors/error-screen";
import { Button } from "@/components/ui/button";
import { fontVariables } from "@/lib/fonts";
import "./globals.css";

/** Last-resort 500 page for errors in the root layout itself; it renders its own document. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en" className={`${fontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <title>Something went wrong | EcoCollect</title>
        <ErrorScreen
          code="500"
          icon={ServerCrash}
          title="Something went wrong"
          description="EcoCollect couldn't load. Please try again in a moment."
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
        />
      </body>
    </html>
  );
}
