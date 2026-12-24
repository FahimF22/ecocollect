import type { Metadata } from "next";
import { SessionCheck } from "@/components/dashboard/session-check";

export const metadata: Metadata = { title: "My dashboard" };

export default function CustomerDashboardPage() {
  return <SessionCheck title="Customer dashboard" />;
}
