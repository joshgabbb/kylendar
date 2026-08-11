"use client";

import { useQuery } from "@tanstack/react-query";
import { dateKey } from "@/utils/date";
import type { CalendarDaySummary } from "@/types/calendar";

async function fetchRange(start: Date, end: Date): Promise<Record<string, CalendarDaySummary>> {
  const params = new URLSearchParams({ start: dateKey(start), end: dateKey(end) });
  const res = await fetch(`/api/calendar/range?${params.toString()}`);
  if (!res.ok) throw new Error("Failed to load calendar data");
  const body = await res.json();
  return body.days;
}

export function useCalendarRange(start: Date, end: Date) {
  return useQuery({
    queryKey: ["calendar-range", dateKey(start), dateKey(end)],
    queryFn: () => fetchRange(start, end),
    staleTime: 30_000,
  });
}
