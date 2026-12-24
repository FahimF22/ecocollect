import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create a free EcoCollect account to request waste pickups and track recycling.",
};

export default function RegisterPage() {
  return <RegisterForm />;
}
