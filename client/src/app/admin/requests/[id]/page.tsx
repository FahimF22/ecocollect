import type { Metadata } from "next";
import { AdminRequestDetails } from "@/components/admin/requests/admin-request-details";

export const metadata: Metadata = { title: "Request details" };

export default function AdminRequestDetailsPage() {
  return <AdminRequestDetails />;
}
