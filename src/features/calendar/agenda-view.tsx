"use client";

import Link from "next/link";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
import type { CalendarDaySummary } from "@/types/calendar";

interface AgendaViewProps {
  days: Record<string, CalendarDaySummary>;
  statusFilter: string | null;
}

export function AgendaView({ days, statusFilter }: AgendaViewProps) {
  const sortedDates = Object.keys(days).sort();
  const withContent = sortedDates.filter((key) => {
    const d = days[key];
    return !!d && (d.activityCount > 0 || d.scheduleBlocks.length > 0);
  });

  if (withContent.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border py-16 text-center text-sm text-muted-foreground">
        Nothing scheduled in this range.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {withContent.map((key) => {
        const summary = days[key];
        if (!summary) return null;
        const activities = statusFilter
          ? summary.activities.filter((a) => a.status === statusFilter)
          : summary.activities;
        const items = [
          ...summary.scheduleBlocks.map((b) => ({ ...b, kind: "schedule" as const })),
          ...activities.map((a) => ({ ...a, kind: "activity" as const })),
        ].sort((a, b) => (a.startTime ?? "").localeCompare(b.startTime ?? ""));

        if (items.length === 0) return null;

        return (
          <div key={key}>
            <Link href={`/day/${key}`} className="mb-2 block text-sm font-medium hover:underline">
              {format(parseISO(key), "EEEE, MMMM d")}
            </Link>
            <div className="flex flex-col gap-1.5">
              {items.map((item) => (
                <div
                  key={`${item.kind}:${item.id}`}
                  className={cn(
                    "flex items-center gap-3 rounded-lg border border-border px-3 py-2",
                    item.kind === "schedule" ? "border-l-4 border-l-time" : "border-l-4 border-l-money",
                  )}
                >
                  <span className="w-16 shrink-0 font-mono text-xs text-muted-foreground">
                    {item.startTime ? format(new Date(item.startTime), "h:mm a") : "—"}
                  </span>
                  <span className="text-sm">{item.title}</span>
                  {item.kind === "activity" && "status" in item && (
                    <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                      {item.status}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
