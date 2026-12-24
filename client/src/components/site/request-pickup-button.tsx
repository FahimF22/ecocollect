"use client";

import { Truck } from "lucide-react";
import Link from "next/link";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { dashboardFor, useSession } from "@/lib/auth-client";

const REQUEST_PATH = "/dashboard/request-pickup";

interface RequestPickupButtonProps extends Omit<ComponentProps<typeof Button>, "asChild"> {
  /** Pre-select a category in the request form. */
  categoryId?: string;
  label?: string;
}

/**
 * Customers go straight to the request form; visitors sign in first and come
 * back to it; admins and operators (who don't request pickups) go to their dashboard.
 */
export function RequestPickupButton({
  categoryId,
  label = "Request Waste Pickup",
  ...props
}: RequestPickupButtonProps) {
  const { data: session } = useSession();
  const target = categoryId ? `${REQUEST_PATH}?category=${categoryId}` : REQUEST_PATH;

  let href = `/login?callbackUrl=${encodeURIComponent(target)}`;
  if (session) {
    const role = session.user.role ?? "customer";
    href = role === "customer" ? target : dashboardFor(role);
  }

  return (
    <Button asChild {...props}>
      <Link href={href}>
        <Truck />
        {label}
      </Link>
    </Button>
  );
}
