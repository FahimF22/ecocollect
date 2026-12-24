import type { PaymentRecord } from "@/types/admin";

const BRANDS: Record<string, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  discover: "Discover",
  diners: "Diners Club",
  jcb: "JCB",
  unionpay: "UnionPay",
};

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

/** "Visa •••• 4242", or the method when no card details were recorded. */
export function methodLabel(payment: Pick<PaymentRecord, "method" | "cardBrand" | "cardLast4">) {
  if (payment.cardBrand || payment.cardLast4) {
    const brand = payment.cardBrand
      ? (BRANDS[payment.cardBrand] ?? capitalize(payment.cardBrand))
      : "Card";
    return payment.cardLast4 ? `${brand} •••• ${payment.cardLast4}` : brand;
  }
  return payment.method === "card" ? "Card" : capitalize(payment.method.replace(/_/g, " "));
}

/** The most meaningful moment of an attempt: when it was paid, refunded or started. */
export const paymentDate = (payment: Pick<PaymentRecord, "paidAt" | "refundedAt" | "createdAt">) =>
  payment.paidAt ?? payment.refundedAt ?? payment.createdAt;

/** Shown wherever customers pay while Stripe runs in test mode. */
export const TEST_CARD_HINT =
  "Test mode: pay with card 4242 4242 4242 4242, any future expiry date and any CVC.";
