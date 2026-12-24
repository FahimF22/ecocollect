import type { Metadata } from "next";
import { PricingManager } from "@/components/admin/pricing/pricing-manager";

export const metadata: Metadata = { title: "Pricing" };

export default function AdminPricingPage() {
  return <PricingManager />;
}
