"use client";

import { REQUEST_STATUS_META, type RequestStatus } from "@/lib/status";
import { cn } from "@/lib/utils";
import type { StatusCounts } from "@/types/admin";

interface StatusTabsProps {
  value: string;
  onChange: (value: string) => void;
  counts?: StatusCounts;
  statuses: readonly RequestStatus[];
}

/** Horizontal status filter with counts; scrolls sideways on narrow screens. */
export function StatusTabs({ value, onChange, counts, statuses }: StatusTabsProps) {
  const tabs = [
    { value: "all", label: "All", count: counts?.ALL },
    ...statuses.map((status) => ({
      value: status,
      label: REQUEST_STATUS_META[status].label,
      count: counts?.[status],
    })),
  ];

  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <div role="tablist" aria-label="Filter by status" className="flex w-max gap-1.5">
        {tabs.map((tab) => {
          const active = value === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.value)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
              )}
            >
              {tab.label}
              <span
                className={cn(
                  "min-w-5 rounded-full px-1.5 text-xs tabular-nums",
                  active ? "bg-primary-foreground/20" : "bg-muted",
                )}
              >
                {tab.count ?? 0}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
