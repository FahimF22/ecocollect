"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Inbox,
  Recycle,
  Scale,
} from "lucide-react";
import Link from "next/link";
import { ChartCard } from "@/components/charts/chart-card";
import { monthLong, monthTick } from "@/components/charts/chart-utils";
import { ColumnChart } from "@/components/charts/column-chart";
import { HorizontalBarChart } from "@/components/charts/horizontal-bar-chart";
import { RecyclingSplit } from "@/components/charts/recycling-split";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageIntro } from "@/components/dashboard/page-intro";
import { QueryError } from "@/components/dashboard/query-error";
import { SectionCard } from "@/components/dashboard/section-card";
import { StatCard } from "@/components/dashboard/stat-card";
import { RequestsTable } from "@/components/requests/requests-table";
import { StatusBreakdown } from "@/components/requests/status-breakdown";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatKg, formatNumber } from "@/lib/format";
import type { OperatorSummary } from "@/types/admin";

/** Operator home: workload cards, upcoming pickups and progress. */
export function OperatorOverview() {
  const { data: session } = useSession();
  const firstName = session?.user.name.split(" ")[0];
  const summary = useQuery({
    queryKey: ["operator", "summary"],
    queryFn: () => api<OperatorSummary>("/operator/requests/summary").then((res) => res.data),
  });
  const data = summary.data;
  const loading = summary.isPending;
  const monthly = data?.monthly ?? [];
  const categories = data?.categories ?? [];

  return (
    <>
      <PageIntro
        title={firstName ? `Hello, ${firstName}` : "Hello"}
        description="Your pickups at a glance: what is new, what is scheduled and what needs recycling."
        actions={
          <Button asChild variant="outline">
            <Link href="/operator/requests">
              <ClipboardList />
              All assigned requests
            </Link>
          </Button>
        }
      />

      {summary.isError ? (
        <div className="rounded-xl border bg-card">
          <QueryError error={summary.error} onRetry={() => summary.refetch()} />
        </div>
      ) : (
        <div className="space-y-6">
          {data && data.toProcess > 0 && (
            <div className="flex flex-col gap-3 rounded-xl border border-primary/25 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Recycle className="mt-0.5 size-5 shrink-0 text-primary" />
                <p>
                  <span className="font-medium">
                    {data.toProcess === 1
                      ? "1 paid pickup needs recycling records"
                      : `${data.toProcess} paid pickups need recycling records`}
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    The customer has paid. Record how each category was sorted to complete it.
                  </span>
                </p>
              </div>
              <Button asChild className="shrink-0">
                <Link href="/operator/recycling">
                  Record recycling
                  <ArrowRight />
                </Link>
              </Button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
            <StatCard
              label="Total assigned requests"
              icon={ClipboardList}
              value={formatNumber(data?.totalAssigned ?? 0)}
              hint="All pickups given to you"
              loading={loading}
            />
            <StatCard
              label="New assigned requests"
              icon={Inbox}
              accent="amber"
              value={formatNumber(data?.newAssigned ?? 0)}
              hint="Waiting for your schedule"
              loading={loading}
            />
            <StatCard
              label="Scheduled pickups"
              icon={CalendarClock}
              accent="sky"
              value={formatNumber(data?.scheduled ?? 0)}
              hint="Pickup time confirmed"
              loading={loading}
            />
            <StatCard
              label="Collected requests"
              icon={Scale}
              accent="slate"
              value={formatNumber(data?.collected ?? 0)}
              hint="Not completed yet"
              loading={loading}
            />
            <StatCard
              label="Completed requests"
              icon={CheckCircle2}
              accent="violet"
              value={formatNumber(data?.completed ?? 0)}
              hint={`${formatKg(data?.recycledKg ?? 0)} recycled`}
              loading={loading}
              className="col-span-2 lg:col-span-1"
            />
          </div>

          <section className="min-w-0 overflow-hidden rounded-xl border bg-card">
            <div className="flex items-center justify-between gap-3 border-b px-5 py-4">
              <div>
                <h2 className="font-heading text-lg font-semibold">Upcoming pickups</h2>
                <p className="text-sm text-muted-foreground">Scheduled, soonest first</p>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/operator/requests?status=SCHEDULED&sort=scheduledDate%3Aasc">
                  View all
                  <ArrowRight />
                </Link>
              </Button>
            </div>
            {data && data.upcoming.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title="No scheduled pickups"
                description="Confirm the schedule of your new assignments and they will show up here."
              />
            ) : (
              <RequestsTable
                requests={data?.upcoming ?? []}
                loading={loading}
                hrefFor={(id) => `/operator/requests/${id}`}
                showCustomer
              />
            )}
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard
              title="Total collected waste"
              description="Weighed at your pickups, and how it was sorted"
            >
              {data ? (
                <div className="space-y-4">
                  <p className="font-heading text-3xl font-bold tracking-tight tabular-nums">
                    {formatKg(data.collectedKg)}
                  </p>
                  <RecyclingSplit
                    recycledKg={data.recycledKg}
                    nonRecycledKg={data.nonRecycledKg}
                    pendingKg={data.pendingKg}
                  />
                </div>
              ) : (
                <Skeleton className="h-40 w-full" />
              )}
            </SectionCard>
            <SectionCard title="Status overview" description="All your assignments by stage">
              {data ? (
                <StatusBreakdown counts={data.statusCounts} empty="No assignments yet." />
              ) : (
                <Skeleton className="h-32 w-full" />
              )}
            </SectionCard>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard
              title="Collection statistics"
              description="Pickups you collected per month, last 6 months"
              loading={loading}
              empty={
                monthly.every((m) => m.pickups === 0) &&
                "No pickups collected in the last 6 months."
              }
              table={{
                columns: [
                  { label: "Month" },
                  { label: "Pickups", numeric: true },
                  { label: "Weight", numeric: true },
                ],
                rows: monthly.map((m) => ({
                  key: m.month,
                  cells: [monthLong(m.month), formatNumber(m.pickups), formatKg(m.weightKg)],
                })),
              }}
            >
              <ColumnChart
                data={monthly.map((m) => ({
                  key: m.month,
                  value: m.pickups,
                  details: [{ label: "collected", value: formatKg(m.weightKg) }],
                }))}
                seriesLabel="pickups"
                format={formatNumber}
                tickLabel={monthTick}
                tooltipTitle={monthLong}
              />
            </ChartCard>

            <ChartCard
              title="Waste category distribution"
              description="Weight you collected per category, largest first"
              loading={loading}
              empty={categories.length === 0 && "Collected waste will show up here by category."}
              table={{
                columns: [
                  { label: "Category" },
                  { label: "Collected", numeric: true },
                  { label: "Pickups", numeric: true },
                ],
                rows: categories.map((c) => ({
                  key: c.category,
                  cells: [c.name, formatKg(c.collectedKg), formatNumber(c.requests)],
                })),
              }}
            >
              <HorizontalBarChart
                data={categories.map((c) => ({
                  key: c.category,
                  label: c.name,
                  value: c.collectedKg,
                  details: [{ label: "pickups", value: formatNumber(c.requests) }],
                }))}
                seriesLabel="collected"
                format={formatKg}
              />
            </ChartCard>
          </div>
        </div>
      )}
    </>
  );
}
