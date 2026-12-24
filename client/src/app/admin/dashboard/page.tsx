import type { Metadata } from "next";
import { SessionCheck } from "@/components/dashboard/session-check";

export const metadata: Metadata = { title: "Admin dashboard" };

export default function AdminDashboardPage() {
  return <SessionCheck title="Admin dashboard" />;
}
