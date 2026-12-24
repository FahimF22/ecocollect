"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AXIS_TICK, CHART, axisNumber } from "./chart-utils";
import { ChartTooltipBox, type TooltipRow } from "./chart-tooltip";

export interface ColumnDatum {
  key: string;
  value: number;
  /** More lines for the tooltip (e.g. the number of pickups behind a weight). */
  details?: TooltipRow[];
}

interface ColumnChartProps {
  data: ColumnDatum[];
  /** What one column measures, e.g. "requests". */
  seriesLabel: string;
  format: (value: number) => string;
  tickLabel?: (key: string) => string;
  tooltipTitle?: (key: string) => string;
  height?: number;
  allowDecimals?: boolean;
}

/**
 * One series over time as thin columns (24px max, rounded tops). Only the latest
 * column is labelled; the axis, tooltip and table view carry the rest.
 */
export function ColumnChart({
  data,
  seriesLabel,
  format,
  tickLabel = (key) => key,
  tooltipTitle = (key) => key,
  height = 240,
  allowDecimals = false,
}: ColumnChartProps) {
  const lastIndex = data.length - 1;

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 480, height }}>
        <BarChart data={data} margin={{ top: 22, right: 4, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={CHART.grid} />
          <XAxis
            dataKey="key"
            tickFormatter={tickLabel}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={{ stroke: CHART.axis }}
            interval="preserveStartEnd"
            minTickGap={8}
          />
          <YAxis
            tickFormatter={axisNumber}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            allowDecimals={allowDecimals}
            width={44}
          />
          <Tooltip
            cursor={{ fill: CHART.grid, opacity: 0.6 }}
            content={({ active, payload, label }) => {
              const datum = payload?.[0]?.payload as ColumnDatum | undefined;
              if (!active || !datum) return null;
              return (
                <ChartTooltipBox
                  title={tooltipTitle(String(label))}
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
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
            activeBar={{ fillOpacity: 0.8 }}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="value"
              content={({ x, y, width, value, index }) =>
                index === lastIndex && Number(value) > 0 ? (
                  <text
                    x={Number(x) + Number(width) / 2}
                    y={Number(y) - 6}
                    textAnchor="middle"
                    fontSize={12}
                    fontWeight={600}
                    fill="var(--foreground)"
                  >
                    {format(Number(value))}
                  </text>
                ) : null
              }
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
