"use client";

import { LayoutDashboard, LogOut, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useSignOut } from "@/components/auth/sign-out-button";
import { Logo } from "@/components/brand/logo";
import { UserAvatar, UserMenu } from "@/components/site/user-menu";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { dashboardFor, profileFor, useSession } from "@/lib/auth-client";
import { PUBLIC_NAV } from "@/lib/config";
import { cn } from "@/lib/utils";

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

export function Navbar() {
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { signOut, pending: signingOut } = useSignOut();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const user = session?.user;

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-300",
        scrolled
          ? "border-border/70 bg-background/85 shadow-[0_1px_12px_-6px_rgb(0_0_0/0.15)] backdrop-blur-lg"
          : "border-transparent bg-background",
      )}
    >
      <nav className="container-page flex h-16 items-center justify-between gap-4 lg:h-18">
        <Logo />

        <ul className="hidden items-center gap-1 md:flex">
          {PUBLIC_NAV.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive(pathname, item.href) ? "page" : undefined}
                className={cn(
                  "relative rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
                  "aria-[current=page]:bg-secondary aria-[current=page]:text-secondary-foreground",
                )}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 md:flex">
            {isPending ? (
              <Skeleton className="h-9 w-40 rounded-full" />
            ) : user ? (
              <>
                <Button asChild variant="outline" className="rounded-full">
                  <Link href={dashboardFor(user.role)}>
                    <LayoutDashboard />
                    Dashboard
                  </Link>
                </Button>
                <UserMenu user={user} />
              </>
            ) : (
              <>
                <Button asChild variant="ghost" className="rounded-full">
                  <Link href="/login">Login</Link>
                </Button>
                <Button asChild className="rounded-full px-5">
                  <Link href="/register">Register</Link>
                </Button>
              </>
            )}
          </div>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[85vw] max-w-sm gap-0 p-0">
              <SheetHeader className="border-b px-5 py-4">
                <SheetTitle asChild>
                  <div>
                    <Logo />
                  </div>
                </SheetTitle>
              </SheetHeader>

              {user && (
                <div className="flex items-center gap-3 border-b px-5 py-4">
                  <UserAvatar user={user} className="size-10" />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{user.name}</p>
                    <p className="truncate text-xs text-muted-foreground capitalize">
                      {user.role ?? "customer"} · {user.email}
                    </p>
                  </div>
                </div>
              )}

              <ul className="flex flex-col gap-1 p-3">
                {PUBLIC_NAV.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={isActive(pathname, item.href) ? "page" : undefined}
                      className="block rounded-lg px-3 py-2.5 font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-[current=page]:bg-secondary aria-[current=page]:text-secondary-foreground"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>

              <Separator />

              <div className="flex flex-col gap-2 p-5">
                {isPending ? (
                  <Skeleton className="h-10 w-full" />
                ) : user ? (
                  <>
                    <Button asChild onClick={() => setOpen(false)}>
                      <Link href={dashboardFor(user.role)}>
                        <LayoutDashboard />
                        Dashboard
                      </Link>
                    </Button>
                    <Button asChild variant="outline" onClick={() => setOpen(false)}>
                      <Link href={profileFor(user.role)}>Profile</Link>
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      disabled={signingOut}
                      onClick={() => {
                        setOpen(false);
                        void signOut();
                      }}
                    >
                      <LogOut />
                      Logout
                    </Button>
                  </>
                ) : (
                  <>
                    <Button asChild onClick={() => setOpen(false)}>
                      <Link href="/register">Register</Link>
                    </Button>
                    <Button asChild variant="outline" onClick={() => setOpen(false)}>
                      <Link href="/login">Login</Link>
                    </Button>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
}
