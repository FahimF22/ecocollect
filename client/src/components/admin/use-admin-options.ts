"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { AdminArea, AdminCategory } from "@/types/admin";

/** All categories (active and inactive), for admin pickers. */
export function useCategoryOptions() {
  return useQuery({
    queryKey: ["admin", "categories", "options"],
    queryFn: () =>
      api<AdminCategory[]>("/admin/categories", {
        query: { limit: 100, sortBy: "name", sortOrder: "asc" },
      }).then((res) => res.data),
    staleTime: 60_000,
  });
}

/** All service areas (active and inactive), for admin pickers. */
export function useAreaOptions() {
  return useQuery({
    queryKey: ["admin", "areas", "options"],
    queryFn: () =>
      api<AdminArea[]>("/admin/areas", {
        query: { limit: 100, sortBy: "city", sortOrder: "asc" },
      }).then((res) => res.data),
    staleTime: 60_000,
  });
}
