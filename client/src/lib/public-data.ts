import { cacheLife, cacheTag } from "next/cache";
import type { Area, Category, PublicOverview } from "@/types";
import { API_URL } from "./config";

/**
 * Public data for server-rendered pages, cached for a few minutes. If the API is
 * unreachable (e.g. during a build) the pages render their empty states and the
 * cache refreshes on a later request.
 */
async function getPublic<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${API_URL}${path}`, { headers: { Accept: "application/json" } });
    if (!response.ok) return null;
    const json = await response.json();
    return (json?.data ?? null) as T | null;
  } catch {
    return null;
  }
}

export async function getActiveCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("categories");
  return (await getPublic<Category[]>("/categories")) ?? [];
}

export async function getActiveAreas(): Promise<Area[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("areas");
  return (await getPublic<Area[]>("/areas")) ?? [];
}

export async function getPublicOverview(): Promise<PublicOverview | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("stats");
  return getPublic<PublicOverview>("/stats/overview");
}
