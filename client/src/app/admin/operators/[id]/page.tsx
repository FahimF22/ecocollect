import type { Metadata } from "next";
import { OperatorDetails } from "@/components/admin/operators/operator-details";

export const metadata: Metadata = { title: "Operator details" };

export default function AdminOperatorDetailsPage() {
  return <OperatorDetails />;
}
