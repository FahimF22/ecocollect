import type { Metadata } from "next";
import { OperatorRequestDetails } from "@/components/operator/operator-request-details";

export const metadata: Metadata = { title: "Request details" };

export default function OperatorRequestDetailsPage() {
  return <OperatorRequestDetails />;
}
