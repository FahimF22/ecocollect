"use client";

import { BarChart3, Table2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export interface ChartTable {
  columns: { label: string; numeric?: boolean }[];
  rows: { key: string; cells: ReactNode[] }[];
}

interface ChartCardProps {
  title: string;
  description?: ReactNode;
  /** The same data as a table: every chart has an accessible twin. */
  table?: ChartTable;
  loading?: boolean;
  /** Shown instead of the chart when there is nothing to plot yet. */
  empty?: ReactNode;
  /** Height of the loading placeholder; match the chart. */
  skeletonClassName?: string;
  className?: string;
  children: ReactNode;
}

/** A titled chart with a chart/table switch. */
export function ChartCard({
  title,
  description,
  table,
  loading,
  empty,
  skeletonClassName = "h-60",
  className,
  children,
}: ChartCardProps) {
  const [showTable, setShowTable] = useState(false);

  return (
    <section className={cn("flex min-w-0 flex-col rounded-xl border bg-card", className)}>
      <div className="flex items-start justify-between gap-3 px-5 pt-4">
        <div className="min-w-0">
          <h2 className="font-heading text-base font-semibold sm:text-lg">{title}</h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {table && !loading && !empty && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="shrink-0 text-muted-foreground"
            aria-pressed={showTable}
            onClick={() => setShowTable((value) => !value)}
          >
            {showTable ? <BarChart3 /> : <Table2 />}
            {showTable ? "Chart" : "Table"}
          </Button>
        )}
      </div>

      <div className="flex-1 px-5 pt-3 pb-5">
        {loading ? (
          <Skeleton className={cn("w-full", skeletonClassName)} />
        ) : empty ? (
          <div
            className={cn(
              "flex items-center justify-center rounded-lg border border-dashed px-6 text-center text-sm text-muted-foreground",
              skeletonClassName,
            )}
          >
            {empty}
          </div>
        ) : showTable && table ? (
          <div className="max-h-80 overflow-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  {table.columns.map((column) => (
                    <TableHead
                      key={column.label}
                      className={cn("first:pl-3", column.numeric && "text-right")}
                    >
                      {column.label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {table.rows.map((row) => (
                  <TableRow key={row.key}>
                    {row.cells.map((cell, index) => (
                      <TableCell
                        key={index}
                        className={cn(
                          "first:pl-3",
                          table.columns[index]?.numeric && "text-right tabular-nums",
                        )}
                      >
                        {cell}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}
