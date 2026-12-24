"use client";

import { Clock } from "lucide-react";
import { useState } from "react";
import { formatKg } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CHART } from "./chart-utils";
import type { ChartTable } from "./chart-card";

interface RecyclingSplitProps {
  recycledKg: number;
  nonRecycledKg: number;
  /** Collected but not sorted yet; shown as a note, not as a part of the bar. */
  pendingKg?: number;
}

const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

/** The same numbers for the chart card's table view. */
export function recyclingTable({
  recycledKg,
  nonRecycledKg,
  pendingKg = 0,
}: RecyclingSplitProps): ChartTable {
  const sorted = recycledKg + nonRecycledKg;
  return {
    columns: [
      { label: "Waste" },
      { label: "Weight", numeric: true },
      { label: "Share", numeric: true },
    ],
    rows: [
      { key: "r", cells: ["Recycled", formatKg(recycledKg), `${percent(recycledKg, sorted)}%`] },
      {
        key: "n",
        cells: ["Not recyclable", formatKg(nonRecycledKg), `${percent(nonRecycledKg, sorted)}%`],
      },
      { key: "p", cells: ["Waiting to be sorted", formatKg(pendingKg), "—"] },
    ],
  };
}

/**
 * One whole (sorted waste) split into recycled and not recyclable: a tall
 * segmented bar with each share printed where it fits, a legend with the weights,
 * and the recycling rate as the headline.
 */
export function RecyclingSplit({ recycledKg, nonRecycledKg, pendingKg = 0 }: RecyclingSplitProps) {
  const [active, setActive] = useState<number | null>(null);
  const sorted = recycledKg + nonRecycledKg;

  const parts = [
    { name: "Recycled", kg: recycledKg, color: CHART.accent, ink: "#ffffff" },
    { name: "Not recyclable", kg: nonRecycledKg, color: CHART.muted, ink: "#0b0b0b" },
  ].map((part) => ({ ...part, share: percent(part.kg, sorted) }));

  return (
    <div className="space-y-4">
      {sorted > 0 ? (
        <>
          <p>
            <span className="font-heading text-4xl font-bold tracking-tight">
              {parts[0]!.share}%
            </span>
            <span className="ml-2 text-sm text-muted-foreground">of sorted waste was recycled</span>
          </p>

          <div
            role="img"
            aria-label={parts.map((p) => `${p.name}: ${formatKg(p.kg)} (${p.share}%)`).join(", ")}
            className="relative flex h-7 gap-0.5"
          >
            {parts.map((part, index) =>
              part.kg > 0 ? (
                <div
                  key={part.name}
                  tabIndex={0}
                  aria-label={`${part.name}: ${formatKg(part.kg)}, ${part.share}%`}
                  onPointerEnter={() => setActive(index)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(index)}
                  onBlur={() => setActive(null)}
                  className={cn(
                    "relative flex min-w-1 items-center rounded px-2 text-xs font-semibold transition-opacity outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active !== null && active !== index && "opacity-70",
                  )}
                  style={{
                    flexGrow: part.kg,
                    flexBasis: 0,
                    background: part.color,
                    color: part.ink,
                  }}
                >
                  {/* Print the share only where it fits comfortably. */}
                  {part.share >= 14 && <span aria-hidden="true">{part.share}%</span>}
                  {active === index && (
                    <span
                      role="tooltip"
                      className="absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 rounded-lg border bg-popover px-3 py-1.5 text-sm font-normal whitespace-nowrap text-popover-foreground shadow-md"
                    >
                      <span className="font-semibold tabular-nums">{formatKg(part.kg)}</span>{" "}
                      <span className="text-muted-foreground">
                        {part.name.toLowerCase()} · {part.share}%
                      </span>
                    </span>
                  )}
                </div>
              ) : null,
            )}
          </div>

          <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
            {parts.map((part) => (
              <li key={part.name} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-sm"
                  style={{ background: part.color }}
                />
                <span className="text-muted-foreground">{part.name}</span>
                <span className="font-semibold tabular-nums">{formatKg(part.kg)}</span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          Nothing has been sorted yet. Results appear here once the waste is sorted for recycling.
        </p>
      )}

      {pendingKg > 0 && (
        <p className="flex items-start gap-2 rounded-lg bg-muted/60 px-3 py-2 text-sm text-muted-foreground">
          <Clock className="mt-0.5 size-4 shrink-0" />
          <span>
            <span className="font-medium text-foreground">{formatKg(pendingKg)}</span> collected and
            waiting to be sorted.
          </span>
        </p>
      )}
    </div>
  );
}
