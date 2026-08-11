"use client";

import Link from "next/link";
import { format } from "date-fns";
import { dateKey } from "@/utils/date";
import { cn } from "@/lib/utils";
import type { CalendarDaySummary } from "@/types/calendar";
import { QuickAddPopover } from "@/features/calendar/quick-add-popover";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

interface DayViewProps {
  anchor: Date;
  days: Record<string, CalendarDaySummary>;
}

export function DayView({ anchor, days }: DayViewProps) {
  const key = dateKey(anchor);
  const summary = days[key];
  const items = [
    ...(summary?.scheduleBlocks.map((b) => ({ ...b, kind: "schedule" as const })) ?? []),
    ...(summary?.activities.map((a) => ({ ...a, kind: "activity" as const })) ?? []),
  ].sort((a, b) => (a.startTime ?? "").localeCompare(b.startTime ?? ""));

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-2xl">{format(anchor, "EEEE, MMMM d")}</h2>
        <div className="flex items-center gap-2">
          <QuickAddPopover date={anchor}>
            <Button size="sm" variant="outline">
              Quick add
            </Button>
          </QuickAddPopover>
          <Button size="sm" asChild>
            <Link href={`/day/${key}`}>
              Open day <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {items.length === 0 && (
          <p className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
            Nothing planned for this day yet.
          </p>
        )}
        {items.map((item) => (
          <div
            key={`${item.kind}:${item.id}`}
            className={cn(
              "flex items-center gap-3 rounded-lg border border-border px-3 py-2.5",
              item.kind === "schedule" ? "border-l-4 border-l-time" : "border-l-4 border-l-money",
            )}
          >
            <span className="w-16 shrink-0 font-mono text-xs text-muted-foreground">
              {item.startTime ? format(new Date(item.startTime), "h:mm a") : "—"}
            </span>
            <span className="text-sm font-medium">{item.title}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
