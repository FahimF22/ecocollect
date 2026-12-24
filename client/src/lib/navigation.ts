import {
  BadgeDollarSign,
  Bot,
  ClipboardList,
  CreditCard,
  Factory,
  LayoutDashboard,
  MapPin,
  PackagePlus,
  Recycle,
  Tags,
  Truck,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "./auth-client";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Only highlight on an exact match (dashboard home pages). */
  exact?: boolean;
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

/** Sidebar navigation for each role's dashboard. */
export const DASHBOARD_NAV: Record<Role, NavGroup[]> = {
  customer: [
    {
      items: [
        { label: "Overview", href: "/dashboard", icon: LayoutDashboard, exact: true },
        { label: "Request pickup", href: "/dashboard/request-pickup", icon: PackagePlus },
        { label: "My requests", href: "/dashboard/requests", icon: ClipboardList },
        { label: "Payments", href: "/dashboard/payments", icon: CreditCard },
        { label: "EcoBot assistant", href: "/dashboard/assistant", icon: Bot },
      ],
    },
    {
      label: "Account",
      items: [{ label: "Profile", href: "/dashboard/profile", icon: UserRound }],
    },
  ],
  operator: [
    {
      items: [
        { label: "Overview", href: "/operator/dashboard", icon: LayoutDashboard, exact: true },
        { label: "Assigned requests", href: "/operator/requests", icon: Truck },
        { label: "Recycling", href: "/operator/recycling", icon: Recycle },
      ],
    },
    { label: "Account", items: [{ label: "Profile", href: "/operator/profile", icon: UserRound }] },
  ],
  admin: [
    {
      items: [{ label: "Overview", href: "/admin/dashboard", icon: LayoutDashboard, exact: true }],
    },
    {
      label: "Operations",
      items: [
        { label: "Requests", href: "/admin/requests", icon: ClipboardList },
        { label: "Payments", href: "/admin/payments", icon: CreditCard },
        { label: "Operators", href: "/admin/operators", icon: Users },
      ],
    },
    {
      label: "Catalogue",
      items: [
        { label: "Categories", href: "/admin/categories", icon: Tags },
        { label: "Pricing", href: "/admin/pricing", icon: BadgeDollarSign },
      ],
    },
    {
      label: "Network",
      items: [
        { label: "Service areas", href: "/admin/areas", icon: MapPin },
        { label: "Recycling centers", href: "/admin/recycling-centers", icon: Factory },
      ],
    },
    { label: "Account", items: [{ label: "Profile", href: "/admin/profile", icon: UserRound }] },
  ],
};

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Admin",
  operator: "Operator",
  customer: "Customer",
};

export const isNavActive = (pathname: string, item: NavItem) =>
  item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(`${item.href}/`);

/** The nav item for the current page, used as the header title. */
export const currentNavItem = (role: Role, pathname: string) =>
  DASHBOARD_NAV[role]
    .flatMap((group) => group.items)
    .filter((item) => isNavActive(pathname, item))
    .sort((a, b) => b.href.length - a.href.length)[0];
