"use client";

import Link from "next/link";
import { useDroppable } from "@dnd-kit/core";
import { format } from "date-fns";
import { dateKey, isSameMonth, isToday } from "@/utils/date";
import { cn } from "@/lib/utils";
import type { CalendarDaySummary } from "@/types/calendar";
import { CommitmentRing } from "@/components/calendar/commitment-ring";
import { QuickAddPopover } from "@/features/calendar/quick-add-popover";
import { DraggableChip } from "@/features/calendar/draggable-chip";

interface DayCellProps {
  date: Date;
  monthAnchor: Date;
  summary: CalendarDaySummary | undefined;
  highlightedIds: Set<string>;
}

const FULL_DAY_MINUTES = 8 * 60;

export function DayCell({ date, monthAnchor, summary, highlightedIds }: DayCellProps) {
  const key = dateKey(date);
  const { setNodeRef, isOver } = useDroppable({ id: key, data: { date: key } });

  const inMonth = isSameMonth(date, monthAnchor);
  const timeRatio = summary ? summary.scheduledMinutes / FULL_DAY_MINUTES : 0;
  const budgetRatio =
    summary && summary.budgetAllocated > 0 ? summary.budgetSpent / summary.budgetAllocated : null;
  const hasContent = !!summary && (summary.activityCount > 0 || summary.scheduleBlocks.length > 0 || summary.taskCount > 0);

  const items = [
    ...(summary?.scheduleBlocks.map((b) => ({ kind: "schedule" as const, id: b.id, title: b.title })) ?? []),
    ...(summary?.activities.map((a) => ({ kind: "activity" as const, id: a.id, title: a.title })) ?? []),
  ];

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "group relative flex min-h-[52px] flex-col gap-1 border-b border-r border-border p-1 transition-colors sm:min-h-[110px] sm:p-1.5 lg:min-h-[150px] lg:p-2.5",
        !inMonth && "bg-muted/40 text-muted-foreground/60",
        isOver && "bg-time-subtle",
      )}
    >
      <div className="flex items-center justify-between">
        <Link
          href={`/day/${key}`}
          className={cn(
            "flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-medium hover:bg-secondary sm:h-6 sm:w-6 sm:text-xs lg:h-7 lg:w-7 lg:text-sm",
            isToday(date) && "bg-primary text-primary-foreground hover:bg-primary",
          )}
        >
          {format(date, "d")}
        </Link>
        {/* Quick-add from the grid is a desktop-hover affordance — on phones
            there's no room for it in a ~50px cell, so people tap through to
            the day instead (same place native calendar apps push this). */}
        <div className="hidden items-center gap-0.5 opacity-0 transition-opacity sm:flex sm:group-hover:opacity-100">
          <QuickAddPopover date={date} />
        </div>
        {hasContent && !isToday(date) && (
          <CommitmentRing
            timeRatio={timeRatio}
            budgetRatio={budgetRatio}
            size={14}
            strokeWidth={2}
            className="absolute right-1 top-1 sm:right-1.5 sm:top-1.5 sm:h-[18px] sm:w-[18px] lg:right-2 lg:top-2 lg:h-6 lg:w-6 sm:group-hover:hidden"
          />
        )}
      </div>

      {/* Mobile: dots only, exactly like Apple/Google Calendar's month view — text chips don't fit a ~50px-wide cell. Tap the cell to see details. */}
      {items.length > 0 && (
        <Link href={`/day/${key}`} className="flex flex-wrap gap-0.5 px-0.5 sm:hidden">
          {items.slice(0, 4).map((item) => (
            <span
              key={`${item.kind}:${item.id}`}
              className={cn("h-1.5 w-1.5 rounded-full", item.kind === "schedule" ? "bg-time" : "bg-money")}
            />
          ))}
        </Link>
      )}

      <div className="hidden flex-1 flex-col gap-1 overflow-hidden sm:flex lg:gap-1.5">
        {items.slice(0, 4).map((item) => (
          <DraggableChip
            key={`${item.kind}:${item.id}`}
            id={`${item.kind}:${item.id}`}
            title={item.title}
            kind={item.kind}
            date={key}
            highlighted={highlightedIds.has(item.id)}
          />
        ))}
        {items.length > 4 && (
          <Link href={`/day/${key}`} className="px-1 text-[11px] text-muted-foreground hover:text-foreground lg:text-xs">
            +{items.length - 4} more
          </Link>
        )}
      </div>
    </div>
  );
}
