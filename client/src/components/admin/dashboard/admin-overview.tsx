"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Hourglass,
  Recycle,
  Scale,
  Truck,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { ChartCard } from "@/components/charts/chart-card";
import { monthLong, monthTick } from "@/components/charts/chart-utils";
import { ColumnChart } from "@/components/charts/column-chart";
import { HorizontalBarChart } from "@/components/charts/horizontal-bar-chart";
import { RecyclingSplit, recyclingTable } from "@/components/charts/recycling-split";
import { TrendAreaChart } from "@/components/charts/trend-area-chart";
import { PageIntro } from "@/components/dashboard/page-intro";
import { QueryError } from "@/components/dashboard/query-error";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatBDT, formatKg, formatNumber } from "@/lib/format";
import { REQUEST_STATUSES, REQUEST_STATUS_META } from "@/lib/status";
import type { AdminDashboard } from "@/types/admin";
import { AreaStatsTable, CenterStatsTable } from "./network-tables";

const plural = (count: number, word: string) =>
  `${formatNumber(count)} ${word}${count === 1 ? "" : "s"}`;

/** Admin home: platform totals, monthly trends and where the waste goes. */
export function AdminOverview() {
  const { data: session } = useSession();
  const firstName = session?.user.name.split(" ")[0];
  const dashboard = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: () => api<AdminDashboard>("/admin/dashboard").then((res) => res.data),
  });
  const data = dashboard.data;
  const loading = dashboard.isPending;
  const cards = data?.cards;

  const monthly = data?.monthly ?? [];
  const noRequests = monthly.every((m) => m.requests === 0);
  const noRevenue = monthly.every((m) => m.revenue === 0);
  const categories = data?.categories ?? [];
  const statuses = REQUEST_STATUSES.map((status) => ({
    key: status,
    label: REQUEST_STATUS_META[status].label,
    value: data?.statusCounts[status] ?? 0,
  }));

  return (
    <>
      <PageIntro
        title={firstName ? `Welcome back, ${firstName}` : "Dashboard"}
        description="Platform activity from live records: requests, revenue and recycling."
        actions={
          <Button asChild variant="outline">
            <Link href="/admin/requests">
              <ClipboardList />
              Manage requests
            </Link>
          </Button>
        }
      />

      {dashboard.isError ? (
        <div className="rounded-xl border bg-card">
          <QueryError error={dashboard.error} onRetry={() => dashboard.refetch()} />
        </div>
      ) : (
        <div className="space-y-6">
          {cards && cards.pending > 0 && (
            <div className="flex flex-col gap-3 rounded-xl border border-amber-300/60 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-800 dark:bg-amber-950/40">
              <div className="flex items-start gap-3">
                <Hourglass className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-300" />
                <p>
                  <span className="font-medium">
                    {plural(cards.pending, "request")} waiting for approval
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    Approve and assign an operator, or reject with a reason.
                  </span>
                </p>
              </div>
              <Button asChild className="shrink-0">
                <Link href="/admin/requests?status=REQUESTED">
                  Review requests
                  <ArrowRight />
                </Link>
              </Button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            <StatCard
              label="Total customers"
              icon={Users}
              value={formatNumber(cards?.totalCustomers)}
              hint="Registered customer accounts"
              loading={loading}
            />
            <StatCard
              label="Total operators"
              icon={Truck}
              accent="slate"
              value={formatNumber(cards?.totalOperators)}
              hint={cards ? `${formatNumber(cards.activeOperators)} active` : undefined}
              loading={loading}
            />
            <StatCard
              label="Total collection requests"
              icon={ClipboardList}
              accent="sky"
              value={formatNumber(cards?.totalRequests)}
              hint="All time"
              loading={loading}
            />
            <StatCard
              label="Pending requests"
              icon={Hourglass}
              accent="amber"
              value={formatNumber(cards?.pending)}
              hint="Waiting for approval"
              loading={loading}
            />
            <StatCard
              label="Scheduled pickups"
              icon={CalendarClock}
              accent="sky"
              value={formatNumber(cards?.scheduled)}
              hint="Pickup time confirmed"
              loading={loading}
            />
            <StatCard
              label="Completed requests"
              icon={CheckCircle2}
              accent="violet"
              value={formatNumber(cards?.completed)}
              hint="Collected, paid and sorted"
              loading={loading}
            />
            <StatCard
              label="Total waste collected"
              icon={Scale}
              accent="slate"
              value={formatKg(cards?.collectedKg)}
              hint="Weighed at pickup"
              loading={loading}
            />
            <StatCard
              label="Total recycled waste"
              icon={Recycle}
              value={formatKg(cards?.recycledKg)}
              hint="Sent to recycling centers"
              loading={loading}
            />
            <StatCard
              label="Total revenue"
              icon={Wallet}
              value={formatBDT(cards?.revenue)}
              hint={cards ? `From ${plural(cards.payments, "verified payment")}` : undefined}
              loading={loading}
              className="col-span-2 lg:col-span-1"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard
              title="Monthly collection requests"
              description="Requests submitted per month, last 12 months"
              loading={loading}
              empty={noRequests && "No requests in the last 12 months yet."}
              table={{
                columns: [
                  { label: "Month" },
                  { label: "Requests", numeric: true },
                  { label: "Completed", numeric: true },
                ],
                rows: monthly.map((m) => ({
                  key: m.month,
                  cells: [monthLong(m.month), formatNumber(m.requests), formatNumber(m.completed)],
                })),
              }}
            >
              <ColumnChart
                data={monthly.map((m) => ({
                  key: m.month,
                  value: m.requests,
                  details: [{ label: "completed so far", value: formatNumber(m.completed) }],
                }))}
                seriesLabel="requests"
                format={formatNumber}
                tickLabel={monthTick}
                tooltipTitle={monthLong}
              />
            </ChartCard>

            <ChartCard
              title="Monthly revenue"
              description="Verified payments per month, last 12 months"
              loading={loading}
              empty={noRevenue && "No payments in the last 12 months yet."}
              table={{
                columns: [
                  { label: "Month" },
                  { label: "Revenue", numeric: true },
                  { label: "Payments", numeric: true },
                ],
                rows: monthly.map((m) => ({
                  key: m.month,
                  cells: [monthLong(m.month), formatBDT(m.revenue), formatNumber(m.payments)],
                })),
              }}
            >
              <TrendAreaChart
                data={monthly.map((m) => ({
                  key: m.month,
                  value: m.revenue,
                  details: [{ label: "payments", value: formatNumber(m.payments) }],
                }))}
                seriesLabel="revenue"
                format={formatBDT}
                tickLabel={monthTick}
                tooltipTitle={monthLong}
              />
            </ChartCard>
          </div>

          <div className="grid gap-6 xl:grid-cols-5">
            <ChartCard
              className="xl:col-span-3"
              title="Waste category distribution"
              description="Weighed waste collected per category, largest first"
              loading={loading}
              empty={categories.length === 0 && "No waste has been collected yet."}
              table={{
                columns: [
                  { label: "Category" },
                  { label: "Collected", numeric: true },
                  { label: "Pickups", numeric: true },
                  { label: "Fees", numeric: true },
                ],
                rows: categories.map((c) => ({
                  key: c.category,
                  cells: [
                    c.name,
                    formatKg(c.collectedKg),
                    formatNumber(c.requests),
                    formatBDT(c.fees),
                  ],
                })),
              }}
            >
              <HorizontalBarChart
                data={categories.map((c) => ({
                  key: c.category,
                  label: c.name,
                  value: c.collectedKg,
                  details: [
                    { label: "pickups", value: formatNumber(c.requests) },
                    { label: "in fees", value: formatBDT(c.fees) },
                  ],
                }))}
                seriesLabel="collected"
                format={formatKg}
              />
            </ChartCard>

            <ChartCard
              className="xl:col-span-2"
              title="Recycled vs non-recycled"
              description="Sorted waste by outcome"
              loading={loading}
              skeletonClassName="h-40"
              table={data && recyclingTable(data.recycling)}
            >
              {data && <RecyclingSplit {...data.recycling} />}
            </ChartCard>
          </div>

          <div className="grid gap-6 xl:grid-cols-5">
            <ChartCard
              className="xl:col-span-2"
              title="Request status distribution"
              description="All requests by workflow stage"
              loading={loading}
              skeletonClassName="h-80"
              empty={(cards?.totalRequests ?? 0) === 0 && "No requests yet."}
              table={{
                columns: [{ label: "Status" }, { label: "Requests", numeric: true }],
                rows: statuses.map((s) => ({
                  key: s.key,
                  cells: [s.label, formatNumber(s.value)],
                })),
              }}
            >
              <HorizontalBarChart
                data={statuses}
                seriesLabel="requests"
                format={formatNumber}
                labelWidth={120}
              />
            </ChartCard>

            <AreaStatsTable className="xl:col-span-3" areas={data?.areas} loading={loading} />
          </div>

          <CenterStatsTable centers={data?.centers} loading={loading} />
        </div>
      )}
    </>
  );
}
