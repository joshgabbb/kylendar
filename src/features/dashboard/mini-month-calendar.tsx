import Link from "next/link";
import { format } from "date-fns";
import { getMonthGridDays, dateKey, isSameMonth, isToday } from "@/utils/date";
import { cn } from "@/lib/utils";
import { CommitmentRing } from "@/components/calendar/commitment-ring";
import type { CalendarDaySummary } from "@/types/calendar";

const WEEKDAY_HEADERS = ["S", "M", "T", "W", "T", "F", "S"];
const FULL_DAY_MINUTES = 8 * 60;

interface MiniMonthCalendarProps {
  anchor: Date;
  days: Record<string, CalendarDaySummary>;
}

export function MiniMonthCalendar({ anchor, days }: MiniMonthCalendarProps) {
  const grid = getMonthGridDays(anchor);

  return (
    <div className="rounded-xl border border-border bg-card shadow-sm">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="font-display text-lg">{format(anchor, "MMMM yyyy")}</h2>
        <Link href="/calendar" className="text-xs text-primary hover:underline">
          Full calendar
        </Link>
      </div>
      <div className="grid grid-cols-7 gap-px bg-border p-px">
        {WEEKDAY_HEADERS.map((label, i) => (
          <div key={i} className="bg-card py-1 text-center text-[10px] font-medium text-muted-foreground">
            {label}
          </div>
        ))}
        {grid.map((date) => {
          const key = dateKey(date);
          const summary = days[key];
          const inMonth = isSameMonth(date, anchor);
          const hasContent = !!summary && (summary.activityCount > 0 || summary.scheduleBlocks.length > 0);
          const timeRatio = summary ? summary.scheduledMinutes / FULL_DAY_MINUTES : 0;
          const budgetRatio = summary && summary.budgetAllocated > 0 ? summary.budgetSpent / summary.budgetAllocated : null;

          return (
            <Link
              key={key}
              href={`/day/${key}`}
              className={cn(
                "relative flex aspect-square flex-col items-center justify-center gap-0.5 bg-card text-xs hover:bg-secondary",
                !inMonth && "text-muted-foreground/40",
              )}
            >
              <span className={cn("flex h-5 w-5 items-center justify-center rounded-full", isToday(date) && "bg-primary text-primary-foreground")}>
                {format(date, "d")}
              </span>
              {hasContent && !isToday(date) && (
                <CommitmentRing timeRatio={timeRatio} budgetRatio={budgetRatio} size={12} strokeWidth={2} />
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
