"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeDollarSign, History, Info } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { toast } from "sonner";
import { PriceHistoryDialog } from "@/components/admin/pricing/price-history-dialog";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageIntro } from "@/components/dashboard/page-intro";
import { QueryError } from "@/components/dashboard/query-error";
import { ActiveBadge } from "@/components/dashboard/status-badge";
import { TableSkeleton } from "@/components/dashboard/table-skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api, errorMessage } from "@/lib/api";
import { formatBDT, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

interface PricingRow {
  _id: string;
  name: string;
  image: string;
  isActive: boolean;
  pricePerKg: number;
  changeCount: number;
  previousPrice: number | null;
  lastChangedAt: string | null;
  lastChangedBy: { name: string } | null;
}

const QUERY_KEY = ["admin", "categories", "pricing"];

/** Inline "new price" input with its own validation and save button. */
function PriceEditor({ row }: { row: PricingRow }) {
  const queryClient = useQueryClient();
  const [value, setValue] = useState("");
  const price = Number(value);
  const invalid = value !== "" && (!(price > 0) || price > 100_000);
  const unchanged = value !== "" && price === row.pricePerKg;

  const save = useMutation({
    mutationFn: () =>
      api(`/admin/categories/${row._id}/price`, { method: "PATCH", body: { pricePerKg: price } }),
    onSuccess: () => {
      toast.success(`${row.name} now costs ${formatBDT(price)} per kg`);
      setValue("");
      queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <form
      className="flex items-start gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (value && !invalid && !unchanged) save.mutate();
      }}
    >
      <div className="w-28">
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">
            ৳
          </span>
          <Input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.5"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={String(row.pricePerKg)}
            aria-label={`New price per kg for ${row.name}`}
            aria-invalid={invalid}
            className="h-8 bg-background pl-6"
          />
        </div>
        {invalid && <p className="mt-1 text-xs text-destructive">Must be above 0</p>}
        {unchanged && <p className="mt-1 text-xs text-muted-foreground">Same as current</p>}
      </div>
      <Button type="submit" size="sm" disabled={!value || invalid || unchanged || save.isPending}>
        {save.isPending && <Spinner />}
        Update
      </Button>
    </form>
  );
}

function LastChange({ row }: { row: PricingRow }) {
  if (row.changeCount === 0) {
    return <span className="text-muted-foreground">Initial price</span>;
  }
  const diff = row.previousPrice === null ? 0 : row.pricePerKg - row.previousPrice;
  return (
    <span>
      <span className={cn("font-medium", diff > 0 ? "text-amber-700" : "text-emerald-700")}>
        {diff > 0 ? "+" : "−"}
        {formatBDT(Math.abs(diff))}
      </span>
      <span className="text-muted-foreground">
        {" "}
        on {formatDate(row.lastChangedAt)}
        {row.lastChangedBy ? ` by ${row.lastChangedBy.name}` : ""}
      </span>
    </span>
  );
}

export function PricingManager() {
  const [historyFor, setHistoryFor] = useState<string | null>(null);

  const pricing = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => api<PricingRow[]>("/admin/categories/pricing").then((res) => res.data),
  });

  const rows = pricing.data ?? [];

  return (
    <>
      <PageIntro
        title="Pricing"
        description="Set the price per kg for each waste category. Every change is recorded."
      />

      <div className="mb-6 flex gap-3 rounded-xl border border-primary/20 bg-secondary/50 p-4 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" />
        <p className="text-secondary-foreground">
          A request saves the price per kg when it is submitted. After collection the system
          calculates <strong>final fee = actual weight × saved price</strong>, so price changes here
          only affect new requests. Operators can never change prices or amounts.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border bg-card">
        {pricing.isError ? (
          <QueryError error={pricing.error} onRetry={() => pricing.refetch()} />
        ) : !pricing.isPending && rows.length === 0 ? (
          <EmptyState
            icon={BadgeDollarSign}
            title="No categories yet"
            description="Create a waste category first, then set its price here."
          />
        ) : (
          <>
            <ul className="divide-y md:hidden">
              {pricing.isPending
                ? Array.from({ length: 4 }, (_, i) => (
                    <li key={i} className="p-4">
                      <Skeleton className="h-16 w-full" />
                    </li>
                  ))
                : rows.map((row) => (
                    <li key={row._id} className="space-y-3 p-4">
                      <div className="flex items-center gap-3">
                        <div className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-muted">
                          <Image
                            src={row.image}
                            alt=""
                            fill
                            sizes="44px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">{row.name}</p>
                          <p className="text-xs">
                            <LastChange row={row} />
                          </p>
                        </div>
                        <p className="text-lg font-semibold tabular-nums">
                          {formatBDT(row.pricePerKg)}
                        </p>
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <PriceEditor row={row} />
                        <Button variant="ghost" size="sm" onClick={() => setHistoryFor(row._id)}>
                          <History />
                          History
                        </Button>
                      </div>
                    </li>
                  ))}
            </ul>

            <Table className="hidden md:table">
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead className="pl-4">Category</TableHead>
                  <TableHead>Current price / kg</TableHead>
                  <TableHead>Last change</TableHead>
                  <TableHead>New price</TableHead>
                  <TableHead className="pr-4 text-right">History</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pricing.isPending ? (
                  <TableSkeleton columns={5} />
                ) : (
                  rows.map((row) => (
                    <TableRow key={row._id}>
                      <TableCell className="pl-4">
                        <div className="flex items-center gap-3">
                          <div className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-muted">
                            <Image
                              src={row.image}
                              alt=""
                              fill
                              sizes="40px"
                              className="object-cover"
                            />
                          </div>
                          <div>
                            <p className="font-medium">{row.name}</p>
                            {!row.isActive && <ActiveBadge active={false} />}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-base font-semibold tabular-nums">
                        {formatBDT(row.pricePerKg)}
                      </TableCell>
                      <TableCell className="text-sm">
                        <LastChange row={row} />
                      </TableCell>
                      <TableCell>
                        <PriceEditor row={row} />
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        <Button variant="ghost" size="sm" onClick={() => setHistoryFor(row._id)}>
                          <History />
                          {row.changeCount > 0 ? `${row.changeCount + 1} prices` : "View"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </>
        )}
      </div>

      <PriceHistoryDialog
        categoryId={historyFor}
        onOpenChange={(open) => !open && setHistoryFor(null)}
      />
    </>
  );
}
