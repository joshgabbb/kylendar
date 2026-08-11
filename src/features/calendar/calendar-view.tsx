"use client";

import { useMemo, useRef, useState } from "react";
import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { CalendarToolbar } from "@/features/calendar/calendar-toolbar";
import { MonthView } from "@/features/calendar/month-view";
import { WeekView } from "@/features/calendar/week-view";
import { DayView } from "@/features/calendar/day-view";
import { AgendaView } from "@/features/calendar/agenda-view";
import { useCalendarRange } from "@/features/calendar/use-calendar-range";
import { useKeyboardShortcuts } from "@/features/calendar/use-keyboard-shortcuts";
import { toDateOnly } from "@/utils/date";
import type { CalendarViewMode } from "@/types/calendar";

export function CalendarView({ initialDate }: { initialDate: Date }) {
  const [anchor, setAnchor] = useState(toDateOnly(initialDate));
  const [viewMode, setViewMode] = useState<CalendarViewMode>("month");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const { rangeStart, rangeEnd } = useMemo(() => {
    switch (viewMode) {
      case "month":
        return { rangeStart: startOfWeek(startOfMonth(anchor)), rangeEnd: endOfWeek(endOfMonth(anchor)) };
      case "week":
        return { rangeStart: startOfWeek(anchor), rangeEnd: endOfWeek(anchor) };
      case "day":
        return { rangeStart: anchor, rangeEnd: anchor };
      case "agenda":
        return { rangeStart: anchor, rangeEnd: addDays(anchor, 30) };
    }
  }, [anchor, viewMode]);

  const { data: days = {}, isLoading } = useCalendarRange(rangeStart, rangeEnd);

  function goToPrev() {
    setAnchor((d) => {
      if (viewMode === "month") return startOfMonth(addMonths(d, -1));
      if (viewMode === "week") return addWeeks(d, -1);
      return addDays(d, -1);
    });
  }
  function goToNext() {
    setAnchor((d) => {
      if (viewMode === "month") return startOfMonth(addMonths(d, 1));
      if (viewMode === "week") return addWeeks(d, 1);
      return addDays(d, 1);
    });
  }
  function goToToday() {
    setAnchor(toDateOnly(new Date()));
  }

  useKeyboardShortcuts({
    onPrev: goToPrev,
    onNext: goToNext,
    onToday: goToToday,
    onFocusSearch: () => searchRef.current?.focus(),
    onQuickAdd: () => setQuickAddOpen(true),
  });

  return (
    <div>
      <CalendarToolbar
        anchor={anchor}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onPrev={goToPrev}
        onNext={goToNext}
        onToday={goToToday}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        searchRef={searchRef}
        quickAddOpen={quickAddOpen}
        onQuickAddOpenChange={setQuickAddOpen}
      />

      <div className="p-6">
        {isLoading && (
          <div className="grid animate-pulse grid-cols-7 gap-px overflow-hidden rounded-xl border border-border bg-border">
            {Array.from({ length: 42 }).map((_, i) => (
              <div key={i} className="h-24 bg-card" />
            ))}
          </div>
        )}
        {!isLoading && viewMode === "month" && (
          <MonthView anchor={anchor} days={days} highlightedIds={new Set()} />
        )}
        {!isLoading && viewMode === "week" && <WeekView anchor={anchor} days={days} />}
        {!isLoading && viewMode === "day" && <DayView anchor={anchor} days={days} />}
        {!isLoading && viewMode === "agenda" && <AgendaView days={days} statusFilter={statusFilter} />}
      </div>
    </div>
  );
}
