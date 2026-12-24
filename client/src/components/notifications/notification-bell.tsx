"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  BellOff,
  CheckCheck,
  ClipboardList,
  CreditCard,
  Info,
  Recycle,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { api, errorMessage } from "@/lib/api";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/types";

/** How often the unread count is refreshed while the page is open. */
const POLL_INTERVAL_MS = 30_000;

const TYPE_ICON: Record<AppNotification["type"], LucideIcon> = {
  REQUEST: ClipboardList,
  PAYMENT: CreditCard,
  RECYCLING: Recycle,
  ACCOUNT: UserRound,
  SYSTEM: Info,
};

export const notificationKeys = {
  all: ["notifications"] as const,
  unread: ["notifications", "unread-count"] as const,
  latest: ["notifications", "latest"] as const,
};

/** Header bell: polls the unread count and lists the latest notifications. */
export function NotificationBell() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const unread = useQuery({
    queryKey: notificationKeys.unread,
    queryFn: () => api<{ count: number }>("/notifications/unread-count").then((res) => res.data),
    refetchInterval: POLL_INTERVAL_MS,
    staleTime: 0,
  });

  const latest = useQuery({
    queryKey: notificationKeys.latest,
    queryFn: () =>
      api<{ notifications: AppNotification[]; unreadCount: number }>("/notifications", {
        query: { limit: 8 },
      }).then((res) => res.data),
    enabled: open,
    staleTime: 0,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: notificationKeys.all });

  const markRead = useMutation({
    mutationFn: (id: string) => api(`/notifications/${id}/read`, { method: "PATCH" }),
    onSettled: refresh,
  });

  const markAll = useMutation({
    mutationFn: () => api("/notifications/read-all", { method: "PATCH" }),
    onSettled: refresh,
  });

  const count = unread.data?.count ?? 0;

  const openNotification = (notification: AppNotification) => {
    if (!notification.isRead) markRead.mutate(notification._id);
    if (notification.link) {
      setOpen(false);
      router.push(notification.link);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          className="relative rounded-full"
          aria-label={count > 0 ? `Notifications, ${count} unread` : "Notifications"}
        >
          <Bell className="size-5" />
          {count > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex min-w-4.5 items-center justify-center rounded-full bg-destructive px-1 text-[0.65rem] leading-4.5 font-semibold text-white ring-2 ring-background">
              {count > 9 ? "9+" : count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-2rem))] gap-0 p-0">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <div>
            <p className="font-heading font-semibold">Notifications</p>
            <p className="text-xs text-muted-foreground">
              {count > 0 ? `${count} unread` : "You're all caught up"}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={count === 0 || markAll.isPending}
            onClick={() => markAll.mutate()}
          >
            <CheckCheck />
            Mark all read
          </Button>
        </div>

        <div className="max-h-[min(26rem,60vh)] overflow-y-auto">
          {latest.isPending && (
            <div className="space-y-3 p-4">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="size-8 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-2/3" />
                    <Skeleton className="h-3 w-full" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {latest.isError && (
            <p className="p-4 text-sm text-destructive">{errorMessage(latest.error)}</p>
          )}

          {latest.data && latest.data.notifications.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-muted-foreground">
              <BellOff className="size-6" />
              No notifications yet
            </div>
          )}

          {latest.data && latest.data.notifications.length > 0 && (
            <ul className="divide-y">
              {latest.data.notifications.map((notification) => {
                const Icon = TYPE_ICON[notification.type] ?? Info;
                return (
                  <li key={notification._id}>
                    <button
                      type="button"
                      onClick={() => openNotification(notification)}
                      className={cn(
                        "flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/70",
                        !notification.isRead && "bg-secondary/50",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full",
                          notification.isRead
                            ? "bg-muted text-muted-foreground"
                            : "bg-primary/10 text-primary",
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="text-sm font-medium">{notification.title}</span>
                          {!notification.isRead && (
                            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                          )}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">
                          {notification.message}
                        </span>
                        <span className="mt-1 block text-[0.7rem] text-muted-foreground/80">
                          {formatRelative(notification.createdAt)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
