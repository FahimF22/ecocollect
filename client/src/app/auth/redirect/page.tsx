import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Spinner } from "@/components/ui/spinner";
import { postLoginPath } from "@/lib/redirect";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Signing you in", robots: { index: false } };

/** Landing page after Google sign-in: send each role to its own dashboard. */
async function RedirectByRole({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}): Promise<ReactNode> {
  const [session, { next }] = await Promise.all([getSession(), searchParams]);
  if (!session) redirect("/login");
  if (session.user.isActive === false) redirect("/login?error=account_deactivated");
  return redirect(postLoginPath(session.user.role, next));
}

export default function AuthRedirectPage(props: PageProps<"/auth/redirect">) {
  return (
    <div className="grid min-h-svh place-items-center">
      <div className="flex items-center gap-3 text-muted-foreground">
        <Spinner className="size-5" />
        Signing you in…
      </div>
      <Suspense>
        <RedirectByRole searchParams={props.searchParams as Promise<{ next?: string }>} />
      </Suspense>
    </div>
  );
}
