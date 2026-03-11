"use client";

import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { useCallback } from "react";

export interface Filters {
  q: string;
  category: string;
  department: string;
  source: string;
  experience: string;
  startDate: string;
  endDate: string;
  free: string;
  page: string;
}

const FILTER_KEYS: (keyof Filters)[] = [
  "q",
  "category",
  "department",
  "source",
  "experience",
  "startDate",
  "endDate",
  "free",
  "page",
];

export function useFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters: Filters = {
    q: searchParams.get("q") ?? "",
    category: searchParams.get("category") ?? "",
    department: searchParams.get("department") ?? "",
    source: searchParams.get("source") ?? "",
    experience: searchParams.get("experience") ?? "",
    startDate: searchParams.get("startDate") ?? "",
    endDate: searchParams.get("endDate") ?? "",
    free: searchParams.get("free") ?? "",
    page: searchParams.get("page") ?? "1",
  };

  const setFilter = useCallback(
    (key: keyof Filters, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      // Reset to page 1 when changing filters (except page itself)
      if (key !== "page") {
        params.delete("page");
      }
      router.push(`${pathname}?${params.toString()}`);
    },
    [searchParams, router, pathname]
  );

  const clearFilters = useCallback(() => {
    router.push(pathname);
  }, [router, pathname]);

  const hasActiveFilters = FILTER_KEYS.some(
    (key) => key !== "page" && filters[key] !== ""
  );

  return { filters, setFilter, clearFilters, hasActiveFilters };
}
