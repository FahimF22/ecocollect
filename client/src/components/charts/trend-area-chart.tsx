"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AXIS_TICK, CHART, axisNumber } from "./chart-utils";
import { ChartTooltipBox, type TooltipRow } from "./chart-tooltip";

export interface TrendDatum {
  key: string;
  value: number;
  details?: TooltipRow[];
}

interface TrendAreaChartProps {
  data: TrendDatum[];
  seriesLabel: string;
  format: (value: number) => string;
  tickLabel?: (key: string) => string;
  tooltipTitle?: (key: string) => string;
  height?: number;
}

/** One series over time: a 2px line over a 10% wash, crosshair tooltip, end value labelled. */
export function TrendAreaChart({
  data,
  seriesLabel,
  format,
  tickLabel = (key) => key,
  tooltipTitle = (key) => key,
  height = 240,
}: TrendAreaChartProps) {
  const lastIndex = data.length - 1;

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 480, height }}>
        <AreaChart data={data} margin={{ top: 22, right: 12, bottom: 0, left: 0 }}>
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
            width={44}
          />
          <Tooltip
            cursor={{ stroke: CHART.axis, strokeWidth: 1 }}
            content={({ active, payload, label }) => {
              const datum = payload?.[0]?.payload as TrendDatum | undefined;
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
          <Area
            type="linear"
            dataKey="value"
            name={seriesLabel}
            stroke={CHART.accent}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            fill={CHART.accent}
            fillOpacity={0.1}
            dot={false}
            activeDot={{ r: 4, fill: CHART.accent, stroke: CHART.surface, strokeWidth: 2 }}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="value"
              content={({ x, y, value, index }) =>
                index === lastIndex ? (
                  <text
                    x={Number(x)}
                    y={Number(y) - 10}
                    textAnchor="end"
                    fontSize={12}
                    fontWeight={600}
                    fill="var(--foreground)"
                  >
                    {format(Number(value))}
                  </text>
                ) : null
              }
            />
          </Area>
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
