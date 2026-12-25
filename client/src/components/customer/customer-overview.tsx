"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Hourglass,
  PackagePlus,
  Scale,
  Truck,
} from "lucide-react";
import Link from "next/link";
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
import { formatBDT, formatKg, formatNumber } from "@/lib/format";
import type { CustomerSummary } from "@/types/admin";

const requestHref = (id: string) => `/dashboard/requests/${id}`;

/** Customer home: headline numbers, recent requests and a status overview. */
export function CustomerOverview() {
  const { data: session } = useSession();
  const firstName = session?.user.name.split(" ")[0];
  const summary = useQuery({
    queryKey: ["customer", "summary"],
    queryFn: () => api<CustomerSummary>("/requests/summary").then((res) => res.data),
  });
  const data = summary.data;
  const loading = summary.isPending;

  const requestButton = (
    <Button asChild size="lg">
      <Link href="/dashboard/request-pickup">
        <PackagePlus />
        Request pickup
      </Link>
    </Button>
  );

  return (
    <>
      <PageIntro
        title={firstName ? `Welcome back, ${firstName}` : "Welcome back"}
        description="Track your pickups, payments and how much waste you have kept out of landfill."
        actions={requestButton}
      />

      {summary.isError ? (
        <div className="rounded-xl border bg-card">
          <QueryError error={summary.error} onRetry={() => summary.refetch()} />
        </div>
      ) : (
        <div className="space-y-6">
          {data && data.awaitingPayment > 0 && (
            <div className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900 dark:bg-amber-950/40">
              <div className="flex items-start gap-3">
                <CreditCard className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-300" />
                <div>
                  <p className="font-medium">
                    {data.awaitingPayment === 1
                      ? "1 pickup is waiting for payment"
                      : `${data.awaitingPayment} pickups are waiting for payment`}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Your waste was collected and weighed. Pay the final fee to complete the pickup.
                  </p>
                </div>
              </div>
              <Button asChild variant="outline" className="shrink-0 bg-background">
                <Link href="/dashboard/requests?status=AWAITING_PAYMENT">
                  View and pay
                  <ArrowRight />
                </Link>
              </Button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            <StatCard
              label="Total requests"
              icon={ClipboardList}
              value={formatNumber(data?.totalRequests ?? 0)}
              hint="Every pickup you have requested"
              loading={loading}
            />
            <StatCard
              label="Pending requests"
              icon={Hourglass}
              accent="amber"
              value={formatNumber(data?.pending ?? 0)}
              hint="Awaiting approval or a schedule"
              loading={loading}
            />
            <StatCard
              label="Scheduled pickups"
              icon={CalendarClock}
              accent="sky"
              value={formatNumber(data?.scheduled ?? 0)}
              hint="Pickup date confirmed"
              loading={loading}
            />
            <StatCard
              label="Completed collections"
              icon={CheckCircle2}
              accent="violet"
              value={formatNumber(data?.completed ?? 0)}
              hint="Collected, paid and recycled"
              loading={loading}
            />
            <StatCard
              label="Total waste collected"
              icon={Scale}
              accent="slate"
              value={formatKg(data?.collectedKg ?? 0)}
              hint={`${formatKg(data?.recycledKg ?? 0)} recycled`}
              loading={loading}
            />
            <StatCard
              label="Total amount paid"
              icon={CreditCard}
              accent="rose"
              value={formatBDT(data?.totalPaid ?? 0)}
              hint={`${formatNumber(data?.payments ?? 0)} successful payments`}
              loading={loading}
            />
          </div>

          {data && data.totalRequests === 0 ? (
            <div className="rounded-xl border bg-card">
              <EmptyState
                icon={Truck}
                title="No pickups yet"
                description="Tell us what you want to recycle and when. We will send an operator to your door."
                action={requestButton}
              />
            </div>
          ) : (
            <div className="space-y-6">
              <section className="min-w-0 overflow-hidden rounded-xl border bg-card">
                <div className="flex items-center justify-between gap-3 border-b px-5 py-4">
                  <div>
                    <h2 className="font-heading text-lg font-semibold">Recent requests</h2>
                    <p className="text-sm text-muted-foreground">Your five latest pickups</p>
                  </div>
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/dashboard/requests">
                      View all
                      <ArrowRight />
                    </Link>
                  </Button>
                </div>
                <RequestsTable
                  requests={data?.recent ?? []}
                  loading={loading}
                  hrefFor={requestHref}
                />
              </section>
              <div className="grid gap-6 lg:grid-cols-2">
                <SectionCard title="Status overview" description="All your requests by stage">
                  {data ? (
                    <StatusBreakdown counts={data.statusCounts} />
                  ) : (
                    <Skeleton className="h-40 w-full" />
                  )}
                </SectionCard>
                <SectionCard
                  title="Your recycling impact"
                  description="What happened to the waste we collected from you"
                >
                  {data ? (
                    <RecyclingSplit
                      recycledKg={data.recycledKg}
                      nonRecycledKg={data.nonRecycledKg}
                      pendingKg={data.pendingKg}
                    />
                  ) : (
                    <Skeleton className="h-32 w-full" />
                  )}
                </SectionCard>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
