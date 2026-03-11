"use client";

import { useQuery } from "@tanstack/react-query";
import type { EventsApiResponse } from "@/types/event";
import type { Filters } from "./use-filters";

function buildQueryString(filters: Filters): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category);
  if (filters.department) params.set("department", filters.department);
  if (filters.source) params.set("source", filters.source);
  if (filters.experience) params.set("experience", filters.experience);
  if (filters.startDate) params.set("startDate", filters.startDate);
  if (filters.endDate) params.set("endDate", filters.endDate);
  if (filters.free) params.set("free", filters.free);
  if (filters.page && filters.page !== "1") params.set("page", filters.page);
  return params.toString();
}

async function fetchEvents(filters: Filters): Promise<EventsApiResponse> {
  const qs = buildQueryString(filters);
  const res = await fetch(`/api/events?${qs}`);
  if (!res.ok) throw new Error(`Failed to fetch events: ${res.status}`);
  return res.json();
}

export function useEvents(filters: Filters) {
  return useQuery({
    queryKey: ["events", filters],
    queryFn: () => fetchEvents(filters),
    staleTime: 60_000, // 1 minute
    placeholderData: (prev) => prev,
  });
}
