import Link from "next/link";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
import type { UpcomingTask } from "@/services/dashboard";

const PRIORITY_COLORS = ["bg-secondary text-muted-foreground", "bg-time-subtle text-time", "bg-warning/15 text-warning", "bg-destructive/15 text-destructive"];
const PRIORITY_LABELS = ["", "Low", "Med", "High"];

export function UpcomingTasksCard({ tasks }: { tasks: UpcomingTask[] }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <h2 className="mb-3 text-base font-semibold text-foreground">Upcoming Tasks</h2>
      {tasks.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">Nothing on your checklist for the next two weeks.</p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {tasks.map((task) => (
            <Link
              key={task.id}
              href={`/day/${task.date}`}
              className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 hover:bg-secondary/40"
            >
              <span className="min-w-0 flex-1 truncate text-sm">{task.title}</span>
              {task.priority > 0 && (
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium", PRIORITY_COLORS[task.priority])}>
                  {PRIORITY_LABELS[task.priority]}
                </span>
              )}
              <span className="shrink-0 text-xs text-muted-foreground">{format(parseISO(task.date), "MMM d")}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
