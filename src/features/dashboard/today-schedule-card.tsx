import Link from "next/link";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import type { TodayScheduleItem } from "@/services/dashboard";

export function TodayScheduleCard({ items }: { items: TodayScheduleItem[] }) {
  const todayKey = format(new Date(), "yyyy-MM-dd");

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-foreground">Today&apos;s Schedule</h2>
        <Link href={`/day/${todayKey}`} className="text-xs text-primary hover:underline">
          Open day
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">Nothing scheduled today.</p>
      ) : (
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
                {format(new Date(item.startTime), "h:mm a")}
              </span>
              <span className="truncate text-sm">{item.title}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
