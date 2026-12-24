"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

/**
 * List state (search, filters, sort, page) kept in the URL, so it survives a
 * refresh and can be shared. Values equal to their default are left out of the URL.
 * Changing anything but `page` goes back to page 1.
 */
export function useListParams<T extends Record<string, string>>(defaults: T) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const params = useMemo(() => {
    const values = { ...defaults, page: "1" } as T & { page: string };
    for (const key of Object.keys(values)) {
      const value = searchParams.get(key);
      if (value !== null) (values as Record<string, string>)[key] = value;
    }
    return values;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- defaults are a constant per page
  }, [searchParams]);

  const setParams = useCallback(
    (updates: Partial<T & { page: string }>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        const fallback = key === "page" ? "1" : defaults[key];
        if (value === undefined || value === "" || value === fallback) next.delete(key);
        else next.set(key, value);
      }
      if (!("page" in updates)) next.delete("page");
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- defaults are a constant per page
    [pathname, router, searchParams],
  );

  const page = Math.max(1, Number(params.page) || 1);
  return { params, page, setParams };
}
