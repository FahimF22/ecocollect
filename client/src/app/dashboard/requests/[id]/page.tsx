import type { Metadata } from "next";
import { MyRequestDetails } from "@/components/customer/my-request-details";

export const metadata: Metadata = { title: "Request details" };

export default function MyRequestDetailsPage() {
  return <MyRequestDetails />;
}
