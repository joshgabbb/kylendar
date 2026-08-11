import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { getDayDetail } from "@/services/calendar";
import { CommitmentRing } from "@/components/calendar/commitment-ring";
import { ScheduleList } from "@/features/planner/schedule-list";
import { Checklist } from "@/features/planner/checklist";
import { NotesEditor } from "@/features/planner/notes-editor";
import { parseDateOnly } from "@/utils/date";

export default async function DayPage({ params }: { params: Promise<{ date: string }> }) {
  const { date: dateParam } = await params;
  const session = await auth();
  if (!session) notFound();

  const date = parseDateOnly(dateParam);
  if (Number.isNaN(date.getTime())) notFound();

  const day = await getDayDetail(session.user.id, date);
  const timeRatio = day.scheduledMinutes / (8 * 60);
  const budgetRatio = day.budgetAllocated > 0 ? day.budgetSpent / day.budgetAllocated : null;

  if (!day.plannerDayId) notFound(); // getDayDetail always creates the row, but keeps TS honest

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <Link href="/calendar" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to calendar
      </Link>

      <div className="mb-8 flex items-center gap-4">
        <CommitmentRing timeRatio={timeRatio} budgetRatio={budgetRatio} size={48} strokeWidth={4} />
        <div>
          <h1 className="font-display text-3xl">{format(date, "EEEE, MMMM d")}</h1>
          <p className="text-sm text-muted-foreground">
            {day.scheduleBlocks.length} scheduled · {day.activityCount} activities · {day.taskCompletedCount}/{day.taskCount} tasks done
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="flex flex-col gap-8">
          <ScheduleList date={date} plannerDayId={day.plannerDayId} initialBlocks={day.scheduleBlocks} />
          <Checklist plannerDayId={day.plannerDayId} initialTasks={day.tasks} />
        </div>

        <div className="flex flex-col gap-8">
          <NotesEditor plannerDayId={day.plannerDayId} initialContent={day.note?.content} />

          <div>
            <h2 className="mb-2 text-base font-semibold text-foreground">Activities</h2>
            {day.activities.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
                No activities yet — add one from the calendar&apos;s quick add.
              </p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {day.activities.map((a) => (
                  <Link
                    key={a.id}
                    href={`/activity/${a.id}`}
                    className="block rounded-lg border border-l-4 border-border border-l-money px-3 py-2.5 hover:bg-secondary/40"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{a.title}</span>
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                        {a.status}
                      </span>
                    </div>
                    {a.budget && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {a.budget.currency} {a.budget.spent.toLocaleString()} / {a.budget.allocated.toLocaleString()} spent
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              Click an activity to manage its budget, expenses, and details.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
