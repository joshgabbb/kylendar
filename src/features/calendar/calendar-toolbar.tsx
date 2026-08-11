"use client";

import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarSearch } from "@/features/calendar/calendar-search";
import { QuickAddPopover } from "@/features/calendar/quick-add-popover";
import type { CalendarViewMode } from "@/types/calendar";

interface CalendarToolbarProps {
  anchor: Date;
  viewMode: CalendarViewMode;
  onViewModeChange: (mode: CalendarViewMode) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  statusFilter: string | null;
  onStatusFilterChange: (status: string | null) => void;
  searchRef: React.RefObject<HTMLInputElement | null>;
  quickAddOpen: boolean;
  onQuickAddOpenChange: (open: boolean) => void;
}

const titleFormat: Record<CalendarViewMode, string> = {
  month: "MMMM yyyy",
  week: "'Week of' MMM d, yyyy",
  day: "EEEE, MMMM d",
  agenda: "MMMM yyyy",
};

export function CalendarToolbar({
  anchor,
  viewMode,
  onViewModeChange,
  onPrev,
  onNext,
  onToday,
  statusFilter,
  onStatusFilterChange,
  searchRef,
  quickAddOpen,
  onQuickAddOpenChange,
}: CalendarToolbarProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-border px-4 py-3 sm:px-6 sm:py-4">
      {/* Row 1: navigation + title. Quick-add rides along here on mobile
          (icon-only) since there's no room for a labeled button once the
          view tabs and search get their own rows below. */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
          <Button variant="outline" size="sm" className="h-8 shrink-0 px-2.5 text-xs sm:h-9 sm:px-3 sm:text-sm" onClick={onToday}>
            Today
          </Button>
          <div className="flex shrink-0 items-center">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onPrev} aria-label="Previous">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onNext} aria-label="Next">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <h1 className="truncate font-display text-base sm:text-xl">{format(anchor, titleFormat[viewMode])}</h1>
        </div>

        <QuickAddPopover date={anchor}>
          <Button variant="outline" size="icon" className="h-8 w-8 shrink-0 sm:hidden" aria-label="Quick add">
            <Plus className="h-4 w-4" />
          </Button>
        </QuickAddPopover>
      </div>

      {/* Row 2 (mobile only): view switcher gets its own full-width row —
          it's the control people reach for most, so it shouldn't have to
          compete with search/filter for space. */}
      <Tabs value={viewMode} onValueChange={(v) => onViewModeChange(v as CalendarViewMode)} className="sm:hidden">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="month" className="text-xs">Month</TabsTrigger>
          <TabsTrigger value="week" className="text-xs">Week</TabsTrigger>
          <TabsTrigger value="day" className="text-xs">Day</TabsTrigger>
          <TabsTrigger value="agenda" className="text-xs">Agenda</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Row 3 (mobile only): search full-width, filter below it — both
          secondary enough to not need to be visible above the fold. */}
      <div className="flex flex-col gap-2 sm:hidden">
        <CalendarSearch ref={searchRef} />
        <select
          value={statusFilter ?? ""}
          onChange={(e) => onStatusFilterChange(e.target.value || null)}
          className="h-9 w-full rounded-lg border border-input bg-background px-2 text-sm"
        >
          <option value="">All statuses</option>
          <option value="PLANNING">Planning</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {/* Desktop: everything fits comfortably in one row, unchanged. */}
      <div className="hidden flex-wrap items-center gap-3 sm:flex">
        <QuickAddPopover date={anchor} open={quickAddOpen} onOpenChange={onQuickAddOpenChange}>
          <Button variant="outline" size="sm">
            <Plus className="h-3.5 w-3.5" /> Quick add
          </Button>
        </QuickAddPopover>

        <CalendarSearch ref={searchRef} />

        <select
          value={statusFilter ?? ""}
          onChange={(e) => onStatusFilterChange(e.target.value || null)}
          className="h-9 rounded-lg border border-input bg-background px-2 text-sm"
        >
          <option value="">All statuses</option>
          <option value="PLANNING">Planning</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>

        <Tabs value={viewMode} onValueChange={(v) => onViewModeChange(v as CalendarViewMode)}>
          <TabsList>
            <TabsTrigger value="month">Month</TabsTrigger>
            <TabsTrigger value="week">Week</TabsTrigger>
            <TabsTrigger value="day">Day</TabsTrigger>
            <TabsTrigger value="agenda">Agenda</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
    </div>
  );
}
