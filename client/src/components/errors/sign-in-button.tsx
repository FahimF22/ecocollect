"use client";

import { LogIn } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";

/** Sign in, then come back to the page that asked for it. */
export function SignInButton() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const callbackUrl = `${pathname}${search ? `?${search}` : ""}`;

  return (
    <Button asChild size="lg">
      <Link href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`}>
        <LogIn />
        Sign in
      </Link>
    </Button>
  );
}
