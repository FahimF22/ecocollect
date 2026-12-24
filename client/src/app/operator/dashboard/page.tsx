import type { Metadata } from "next";
import { SessionCheck } from "@/components/dashboard/session-check";

export const metadata: Metadata = { title: "Operator dashboard" };

export default function OperatorDashboardPage() {
  return <SessionCheck title="Operator dashboard" />;
}
