"use client";

import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { UserMenu, type MenuUser } from "@/components/site/user-menu";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { Role } from "@/lib/auth-client";
import { currentNavItem } from "@/lib/navigation";
import { SidebarNav } from "./sidebar-nav";

interface DashboardShellProps {
  user: MenuUser & { role: Role };
  children: ReactNode;
}

/**
 * Dashboard frame: a fixed sidebar on large screens, a drawer on small ones,
 * and a sticky header with the page title, notifications and profile menu.
 */
export function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const title = currentNavItem(user.role, pathname)?.label ?? "Dashboard";

  return (
    <div className="min-h-dvh bg-muted/40">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-sidebar text-sidebar-foreground lg:block">
        <SidebarNav role={user.role} />
      </aside>

      <div className="flex min-h-dvh flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur-lg sm:px-6 lg:px-8">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon-lg" className="lg:hidden" aria-label="Open menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="w-72 max-w-[85vw] gap-0 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground [&>button]:text-sidebar-foreground"
            >
              <SheetTitle className="sr-only">Dashboard menu</SheetTitle>
              <SidebarNav role={user.role} onNavigate={() => setMenuOpen(false)} />
            </SheetContent>
          </Sheet>

          <p className="min-w-0 flex-1 truncate font-heading text-lg font-semibold">{title}</p>

          <div className="flex items-center gap-1 sm:gap-2">
            <NotificationBell />
            <UserMenu user={user} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
