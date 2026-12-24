"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import type { Role } from "@/lib/auth-client";
import { DASHBOARD_NAV, ROLE_LABEL, isNavActive } from "@/lib/navigation";
import { cn } from "@/lib/utils";

interface SidebarNavProps {
  role: Role;
  /** Called after a link is clicked (closes the mobile drawer). */
  onNavigate?: () => void;
}

/** Dark sidebar content shared by the desktop sidebar and the mobile drawer. */
export function SidebarNav({ role, onNavigate }: SidebarNavProps) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between gap-2 border-b border-sidebar-border px-5">
        <Logo inverted href="/" />
        <span className="rounded-full bg-sidebar-primary/15 px-2 py-0.5 text-[0.65rem] font-semibold tracking-wide text-sidebar-primary uppercase">
          {ROLE_LABEL[role]}
        </span>
      </div>

      <nav aria-label="Dashboard" className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {DASHBOARD_NAV[role].map((group, index) => (
          <div key={group.label ?? index}>
            {group.label && (
              <p className="mb-2 px-3 text-[0.68rem] font-semibold tracking-[0.14em] text-sidebar-foreground/50 uppercase">
                {group.label}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const active = isNavActive(pathname, item);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/75 transition-colors",
                        "hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                        active && "bg-sidebar-accent text-sidebar-accent-foreground",
                      )}
                    >
                      {active && (
                        <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-sidebar-primary" />
                      )}
                      <item.icon
                        className={cn(
                          "size-4.5 shrink-0",
                          active ? "text-sidebar-primary" : "text-sidebar-foreground/60",
                        )}
                      />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
        >
          <ArrowLeft className="size-4.5" />
          Back to website
        </Link>
      </div>
    </div>
  );
}
