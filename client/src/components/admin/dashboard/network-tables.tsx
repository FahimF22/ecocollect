import Link from "next/link";
import type { ReactNode } from "react";
import { ActiveBadge } from "@/components/dashboard/status-badge";
import { TableSkeleton } from "@/components/dashboard/table-skeleton";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatBDT, formatKg, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AdminDashboard } from "@/types/admin";

function TableCard({
  title,
  description,
  href,
  className,
  children,
}: {
  title: string;
  description: string;
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("flex min-w-0 flex-col rounded-xl border bg-card", className)}>
      <div className="flex items-start justify-between gap-3 px-5 pt-4">
        <div className="min-w-0">
          <h2 className="font-heading text-base font-semibold sm:text-lg">{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <Button asChild variant="ghost" size="sm" className="shrink-0 text-muted-foreground">
          <Link href={href}>Manage</Link>
        </Button>
      </div>
      <div className="px-5 pt-3 pb-5">
        <div className="max-h-96 overflow-auto rounded-lg border">{children}</div>
      </div>
    </section>
  );
}

const num = "text-right tabular-nums";

/** Requests, collected weight and revenue for every service area. */
export function AreaStatsTable({
  areas,
  loading,
  className,
}: {
  areas?: AdminDashboard["areas"];
  loading: boolean;
  className?: string;
}) {
  return (
    <TableCard
      title="Area-wise statistics"
      description="Requests, collected weight and verified revenue by service area"
      href="/admin/areas"
      className={className}
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-3">Area</TableHead>
            <TableHead className="text-right">Requests</TableHead>
            <TableHead className="text-right">Completed</TableHead>
            <TableHead className="text-right">Collected</TableHead>
            <TableHead className="pr-3 text-right">Revenue</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading || !areas ? (
            <TableSkeleton rows={5} columns={5} />
          ) : areas.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                No service areas yet.
              </TableCell>
            </TableRow>
          ) : (
            areas.map((area) => (
              <TableRow key={area.area}>
                <TableCell className="pl-3">
                  <span className="font-medium">{area.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {area.city}
                    {!area.isActive && " · inactive"}
                  </span>
                </TableCell>
                <TableCell className={num}>{formatNumber(area.requests)}</TableCell>
                <TableCell className={num}>{formatNumber(area.completed)}</TableCell>
                <TableCell className={num}>{formatKg(area.collectedKg)}</TableCell>
                <TableCell className={cn(num, "pr-3")}>{formatBDT(area.revenue)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableCard>
  );
}

/** What each recycling center has received from sorted pickups. */
export function CenterStatsTable({
  centers,
  loading,
  className,
}: {
  centers?: AdminDashboard["centers"];
  loading: boolean;
  className?: string;
}) {
  return (
    <TableCard
      title="Recycling center performance"
      description="Items sorted to each center and the weight it received"
      href="/admin/centers"
      className={className}
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-3">Center</TableHead>
            <TableHead className="text-right">Items</TableHead>
            <TableHead className="text-right">Pickups</TableHead>
            <TableHead className="text-right">Recycled</TableHead>
            <TableHead className="text-right">Not recyclable</TableHead>
            <TableHead className="pr-3">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading || !centers ? (
            <TableSkeleton rows={4} columns={6} />
          ) : centers.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                No recycling centers yet.
              </TableCell>
            </TableRow>
          ) : (
            centers.map((center) => (
              <TableRow key={center.center}>
                <TableCell className="pl-3">
                  <span className="font-medium">{center.name}</span>
                  {center.areaName && (
                    <span className="block text-xs text-muted-foreground">{center.areaName}</span>
                  )}
                </TableCell>
                <TableCell className={num}>{formatNumber(center.items)}</TableCell>
                <TableCell className={num}>{formatNumber(center.requests)}</TableCell>
                <TableCell className={num}>{formatKg(center.recyclableKg)}</TableCell>
                <TableCell className={num}>{formatKg(center.nonRecyclableKg)}</TableCell>
                <TableCell className="pr-3">
                  <ActiveBadge active={center.isActive} />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableCard>
  );
}
