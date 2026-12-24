"use client";

import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AXIS_TICK, CHART } from "./chart-utils";
import { ChartTooltipBox, type TooltipRow } from "./chart-tooltip";

export interface BarDatum {
  key: string;
  label: string;
  value: number;
  details?: TooltipRow[];
}

interface HorizontalBarChartProps {
  data: BarDatum[];
  seriesLabel: string;
  format: (value: number) => string;
  /** Room for the row names on the left. */
  labelWidth?: number;
}

const ROW_HEIGHT = 34;

/**
 * Parts compared on one baseline: one hue, 20px bars, each value at its tip
 * (so no value axis is needed). Pass the rows already in the order to show.
 */
export function HorizontalBarChart({
  data,
  seriesLabel,
  format,
  labelWidth = 128,
}: HorizontalBarChartProps) {
  const height = data.length * ROW_HEIGHT + 8;
  const max = Math.max(...data.map((d) => d.value), 0);
  // Room on the right for the longest value printed at a bar tip.
  const longest = Math.max(...data.map((d) => format(d.value).length), 1);
  const right = Math.ceil(longest * 7.5) + 16;

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 480, height }}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right, bottom: 4, left: 0 }}
          barCategoryGap={7}
        >
          <XAxis type="number" hide domain={[0, max > 0 ? "dataMax" : 1]} />
          <YAxis
            type="category"
            dataKey="label"
            width={labelWidth}
            tick={{ ...AXIS_TICK, fill: "var(--foreground)" }}
            tickLine={false}
            axisLine={{ stroke: CHART.axis }}
            interval={0}
          />
          <Tooltip
            cursor={{ fill: CHART.grid, opacity: 0.6 }}
            content={({ active, payload }) => {
              const datum = payload?.[0]?.payload as BarDatum | undefined;
              if (!active || !datum) return null;
              return (
                <ChartTooltipBox
                  title={datum.label}
                  rows={[
                    { label: seriesLabel, value: format(datum.value), color: CHART.accent },
                    ...(datum.details ?? []),
                  ]}
                />
              );
            }}
          />
          <Bar
            dataKey="value"
            name={seriesLabel}
            fill={CHART.accent}
            radius={[0, 4, 4, 0]}
            barSize={20}
            activeBar={{ fillOpacity: 0.8 }}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="value"
              position="right"
              offset={8}
              formatter={(value) => format(Number(value))}
              style={{ fill: "var(--foreground)", fontSize: 12, fontWeight: 600 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
