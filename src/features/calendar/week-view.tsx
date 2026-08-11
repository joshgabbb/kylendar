"use client";

import Link from "next/link";
import { format } from "date-fns";
import { getWeekDays, dateKey, isToday } from "@/utils/date";
import { cn } from "@/lib/utils";
import type { CalendarDaySummary } from "@/types/calendar";
import { QuickAddPopover } from "@/features/calendar/quick-add-popover";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

interface WeekViewProps {
  anchor: Date;
  days: Record<string, CalendarDaySummary>;
}

export function WeekView({ anchor, days }: WeekViewProps) {
  const weekDays = getWeekDays(anchor);

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
      {weekDays.map((date) => {
        const key = dateKey(date);
        const summary = days[key];
        const items = [
          ...(summary?.scheduleBlocks.map((b) => ({ ...b, kind: "schedule" as const })) ?? []),
          ...(summary?.activities.map((a) => ({ ...a, kind: "activity" as const })) ?? []),
        ].sort((a, b) => (a.startTime ?? "").localeCompare(b.startTime ?? ""));

        return (
          <div key={key} className="rounded-xl border border-border">
            <div className="flex items-center justify-between border-b border-border px-3 py-2">
              <Link href={`/day/${key}`} className="text-sm font-medium hover:underline">
                <span className={cn(isToday(date) && "text-primary")}>{format(date, "EEE d")}</span>
              </Link>
              <QuickAddPopover date={date}>
                <Button variant="ghost" size="icon" className="h-6 w-6">
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </QuickAddPopover>
            </div>
            <div className="flex flex-col gap-1.5 p-2">
              {items.length === 0 && (
                <p className="px-1 py-2 text-center text-xs text-muted-foreground">Nothing planned</p>
              )}
              {items.map((item) => (
                <div
                  key={`${item.kind}:${item.id}`}
                  className={cn(
                    "rounded-md px-2 py-1 text-xs",
                    item.kind === "schedule" ? "bg-time-subtle text-time" : "bg-money-subtle text-money",
                  )}
                >
                  {item.startTime && (
                    <span className="mr-1 font-mono">{format(new Date(item.startTime), "h:mma")}</span>
                  )}
                  {item.title}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
