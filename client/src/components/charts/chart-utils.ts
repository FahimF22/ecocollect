/** Colours and helpers shared by every dashboard chart (tokens live in globals.css). */
export const CHART = {
  accent: "var(--chart-accent)",
  muted: "var(--chart-muted)",
  grid: "var(--chart-grid)",
  axis: "var(--chart-axis)",
  text: "var(--muted-foreground)",
  surface: "var(--card)",
} as const;

export const AXIS_TICK = { fill: CHART.text, fontSize: 12 } as const;

const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** Axis ticks: in full under 10,000, compact above (10K, 1.2L). */
export const axisNumber = (value: number) =>
  Math.abs(value) >= 10_000 ? compact.format(value) : whole.format(value);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "2026-12" → "Dec"; January also shows its year ("Jan 27") so a year change is visible. */
export function monthTick(key: string) {
  const [year, month] = key.split("-").map(Number);
  const name = MONTHS[(month ?? 1) - 1];
  return month === 1 ? `${name} ${String(year).slice(2)}` : name;
}

/** "2026-12" → "December 2026" (tooltips and tables). */
export function monthLong(key: string) {
  const [year, month] = key.split("-").map(Number);
  return `${MONTHS_LONG[(month ?? 1) - 1]} ${year}`;
}
