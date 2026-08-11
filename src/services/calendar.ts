import { prisma } from "@/lib/prisma";
import { snapToUtcMidnight, dateKey } from "@/utils/date";
import type { CalendarDaySummary, CalendarDayDetail } from "@/types/calendar";

function minutesBetween(start: Date, end: Date | null): number {
  if (!end) return 0;
  return Math.max(0, (end.getTime() - start.getTime()) / 60000);
}

/**
 * Loads every PlannerDay (and its schedule blocks / activities+budgets /
 * tasks) between [rangeStart, rangeEnd] for one user, and reduces it into a
 * lightweight per-day summary keyed by "yyyy-MM-dd" — cheap enough to hand
 * to the month grid, which renders 42 cells at once.
 */
export async function getCalendarRange(
  userId: string,
  rangeStart: Date,
  rangeEnd: Date,
): Promise<Map<string, CalendarDaySummary>> {
  const days = await prisma.plannerDay.findMany({
    where: {
      userId,
      date: { gte: snapToUtcMidnight(rangeStart), lte: snapToUtcMidnight(rangeEnd) },
    },
    include: {
      scheduleBlocks: { orderBy: { sortOrder: "asc" } },
      tasks: true,
      activities: {
        include: { budget: { include: { categories: true, expenses: true } } },
      },
    },
  });

  const result = new Map<string, CalendarDaySummary>();

  for (const day of days) {
    const key = dateKey(day.date);

    const scheduleBlocks = day.scheduleBlocks.map((b) => ({
      id: b.id,
      title: b.title,
      startTime: b.startTime.toISOString(),
      endTime: b.endTime ? b.endTime.toISOString() : null,
      colorLabel: b.colorLabel,
      sortOrder: b.sortOrder,
      isRecurring: !!b.recurringRuleId,
    }));

    const activities = day.activities.map((a) => {
      const allocated =
        a.budget?.categories.reduce((sum, c) => sum + Number(c.allocatedAmount), 0) ?? 0;
      const spent = a.budget?.expenses.reduce((sum, e) => sum + Number(e.amount), 0) ?? 0;
      return {
        id: a.id,
        title: a.title,
        status: a.status,
        colorLabel: a.colorLabel,
        startTime: a.startTime ? a.startTime.toISOString() : null,
        endTime: a.endTime ? a.endTime.toISOString() : null,
        location: a.location,
        isRecurring: !!a.recurringRuleId,
        budget: a.budget ? { allocated, spent, currency: a.budget.currency } : null,
      };
    });

    const scheduledMinutes =
      scheduleBlocks.reduce((sum, b) => sum + minutesBetween(new Date(b.startTime), b.endTime ? new Date(b.endTime) : null), 0) +
      activities.reduce(
        (sum, a) => sum + (a.startTime ? minutesBetween(new Date(a.startTime), a.endTime ? new Date(a.endTime) : null) : 0),
        0,
      );

    result.set(key, {
      date: key,
      scheduledMinutes,
      budgetAllocated: activities.reduce((sum, a) => sum + (a.budget?.allocated ?? 0), 0),
      budgetSpent: activities.reduce((sum, a) => sum + (a.budget?.spent ?? 0), 0),
      currency: activities.find((a) => a.budget)?.budget?.currency ?? "PHP",
      activityCount: activities.length,
      taskCount: day.tasks.length,
      taskCompletedCount: day.tasks.filter((t) => t.isCompleted).length,
      activities,
      scheduleBlocks,
    });
  }

  return result;
}

/** Gets (or creates) the PlannerDay row for a date, with full detail — used by the day drawer/page. */
export async function getOrCreatePlannerDay(userId: string, date: Date) {
  const normalized = snapToUtcMidnight(date);
  return prisma.plannerDay.upsert({
    where: { userId_date: { userId, date: normalized } },
    update: {},
    create: { userId, date: normalized },
    include: {
      scheduleBlocks: { orderBy: { sortOrder: "asc" } },
      tasks: { orderBy: { sortOrder: "asc" } },
      notes: true,
      activities: {
        include: { budget: { include: { categories: true, expenses: true } }, participants: true },
      },
    },
  });
}

export async function getDayDetail(userId: string, date: Date): Promise<CalendarDayDetail> {
  const day = await getOrCreatePlannerDay(userId, date);
  const key = dateKey(day.date);

  const range = await getCalendarRange(userId, date, date);
  const summary =
    range.get(key) ??
    ({
      date: key,
      scheduledMinutes: 0,
      budgetAllocated: 0,
      budgetSpent: 0,
      currency: "PHP",
      activityCount: 0,
      taskCount: 0,
      taskCompletedCount: 0,
      activities: [],
      scheduleBlocks: [],
    } satisfies CalendarDaySummary);

  return {
    ...summary,
    plannerDayId: day.id,
    tasks: day.tasks
      .filter((t) => !t.activityId)
      .map((t) => ({ id: t.id, title: t.title, isCompleted: t.isCompleted, priority: t.priority, sortOrder: t.sortOrder }))
      .sort((a, b) => a.sortOrder - b.sortOrder),
    note: day.notes[0] ? { id: day.notes[0].id, content: day.notes[0].content } : null,
  };
}
