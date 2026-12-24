import type { Metadata } from "next";
import { OperatorOverview } from "@/components/operator/operator-overview";

export const metadata: Metadata = { title: "Operator dashboard" };

export default function OperatorDashboardPage() {
  return <OperatorOverview />;
}
