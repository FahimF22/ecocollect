const numberFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

/** ৳1,250 or ৳1,250.50 */
export const formatBDT = (amount: number | null | undefined) =>
  `৳${numberFormat.format(amount ?? 0)}`;

/** 12.5 kg */
export const formatKg = (kg: number | null | undefined) => `${numberFormat.format(kg ?? 0)} kg`;

export const formatNumber = (value: number | null | undefined) => numberFormat.format(value ?? 0);

/** 25 Dec 2026 */
export const formatDate = (value: string | Date | null | undefined) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Dhaka",
      })
    : "—";

/** 25 Dec 2026, 10:30 am */
export const formatDateTime = (value: string | Date | null | undefined) =>
  value
    ? new Date(value).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: "Asia/Dhaka",
      })
    : "—";

/** Initials for avatar fallbacks: "Nusrat Jahan" → "NJ" */
export const initials = (name: string | null | undefined) =>
  (name ?? "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

const relativeFormat = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const RELATIVE_STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["week", 604_800],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];

/** "5 minutes ago", "yesterday", "just now" */
export function formatRelative(value: string | Date | null | undefined) {
  if (!value) return "—";
  const seconds = (new Date(value).getTime() - Date.now()) / 1000;
  for (const [unit, size] of RELATIVE_STEPS) {
    if (Math.abs(seconds) >= size) return relativeFormat.format(Math.round(seconds / size), unit);
  }
  return "just now";
}
