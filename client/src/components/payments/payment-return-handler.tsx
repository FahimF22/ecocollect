"use client";

import { useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { PaymentRecord } from "@/types/admin";

const CANCELLED_MESSAGE =
  "Payment cancelled. Nothing was charged; you can pay whenever you're ready.";

/**
 * Handles `?payment=cancelled&attempt=<id>`, where Stripe sends customers who leave
 * the checkout page. The server closes that page so it can't be paid later, and
 * the URL is cleaned up. Renders nothing.
 */
export function PaymentReturnHandler() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const handled = useRef(false);

  const cancelled = searchParams.get("payment") === "cancelled";
  const attempt = searchParams.get("attempt");

  useEffect(() => {
    if (!cancelled || handled.current) return;
    handled.current = true;
    router.replace(pathname, { scroll: false });

    if (!attempt || !/^[a-f\d]{24}$/i.test(attempt)) {
      toast.info(CANCELLED_MESSAGE);
      return;
    }
    api<PaymentRecord>(`/payments/${attempt}/cancel`, { method: "PATCH" })
      .then((res) =>
        res.data.status === "PAID"
          ? toast.success("Your payment was received. Thank you!")
          : toast.info(CANCELLED_MESSAGE),
      )
      .catch(() => toast.info(CANCELLED_MESSAGE))
      .finally(() => queryClient.invalidateQueries({ queryKey: ["customer"] }));
  }, [attempt, cancelled, pathname, queryClient, router]);

  return null;
}
