import Link from "next/link";
import { format, parseISO } from "date-fns";
import type { UpcomingEvent } from "@/services/dashboard";

export function UpcomingEventsCard({ events }: { events: UpcomingEvent[] }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <h2 className="mb-3 text-base font-semibold text-foreground">Upcoming Events</h2>
      {events.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">No activities planned in the next two weeks.</p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {events.map((event) => (
            <Link
              key={event.id}
              href={`/activity/${event.id}`}
              className="flex items-center justify-between rounded-lg border border-l-4 border-border border-l-money px-3 py-2 hover:bg-secondary/40"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{event.title}</p>
                {event.location && <p className="truncate text-xs text-muted-foreground">{event.location}</p>}
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">{format(parseISO(event.date), "MMM d")}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
