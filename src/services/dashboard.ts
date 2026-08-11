import { prisma } from "@/lib/prisma";
import { toDateOnly, dateKey } from "@/utils/date";
import { startOfMonth, endOfMonth, addDays } from "date-fns";

export interface UpcomingTask {
  id: string;
  title: string;
  priority: number;
  date: string;
}

export interface TodayScheduleItem {
  id: string;
  title: string;
  startTime: string;
  kind: "schedule" | "activity";
}

export interface UpcomingEvent {
  id: string;
  title: string;
  date: string;
  status: string;
  location: string | null;
}

export interface RecentExpense {
  id: string;
  name: string;
  amount: number;
  currency: string;
  date: string;
  activityTitle: string;
  status: "PLANNED" | "PAID";
}

export interface MonthlyBudgetSummary {
  totalAllocated: number;
  totalSpent: number;
  totalPlanned: number;
  activityCount: number;
}

export interface DashboardData {
  upcomingTasks: UpcomingTask[];
  todaySchedule: TodayScheduleItem[];
  upcomingEvents: UpcomingEvent[];
  recentExpenses: RecentExpense[];
  monthlyBudget: MonthlyBudgetSummary;
}

const UPCOMING_WINDOW_DAYS = 14;
const RECENT_EXPENSES_LIMIT = 6;
const UPCOMING_TASKS_LIMIT = 8;
const UPCOMING_EVENTS_LIMIT = 6;

export async function getDashboardData(userId: string, referenceDate: Date = new Date()): Promise<DashboardData> {
  const today = toDateOnly(referenceDate);
  const windowEnd = toDateOnly(addDays(referenceDate, UPCOMING_WINDOW_DAYS));
  const monthStart = toDateOnly(startOfMonth(referenceDate));
  const monthEnd = toDateOnly(endOfMonth(referenceDate));

  const [todayDay, upcomingTaskRows, upcomingActivityRows, monthlyBudgets, recentExpenseRows] = await Promise.all([
    // Today's schedule + activities
    prisma.plannerDay.findFirst({
      where: { userId, date: today },
      include: {
        scheduleBlocks: { orderBy: { startTime: "asc" } },
        activities: { orderBy: { startTime: "asc" } },
      },
    }),

    // Incomplete tasks across the upcoming window
    prisma.task.findMany({
      where: {
        userId,
        isCompleted: false,
        plannerDay: { date: { gte: today, lte: windowEnd } },
      },
      include: { plannerDay: true },
      orderBy: [{ priority: "desc" }, { plannerDay: { date: "asc" } }],
      take: UPCOMING_TASKS_LIMIT,
    }),

    // Upcoming activities across the window
    prisma.activity.findMany({
      where: {
        plannerDay: { userId, date: { gte: today, lte: windowEnd } },
        status: { in: ["PLANNING", "CONFIRMED"] },
      },
      include: { plannerDay: true },
      orderBy: { plannerDay: { date: "asc" } },
      take: UPCOMING_EVENTS_LIMIT,
    }),

    // Every activity budget for the current month, with categories+expenses for totals
    prisma.activity.findMany({
      where: { plannerDay: { userId, date: { gte: monthStart, lte: monthEnd } } },
      include: { budget: { include: { categories: true, expenses: true } } },
    }),

    // Recent expenses across the whole account, most recent first
    prisma.expense.findMany({
      where: { budget: { activity: { plannerDay: { userId } } } },
      include: { budget: { include: { activity: true } } },
      orderBy: { date: "desc" },
      take: RECENT_EXPENSES_LIMIT,
    }),
  ]);

  const todaySchedule: TodayScheduleItem[] = todayDay
    ? [
        ...todayDay.scheduleBlocks.map((b) => ({
          id: b.id,
          title: b.title,
          startTime: b.startTime.toISOString(),
          kind: "schedule" as const,
        })),
        ...todayDay.activities
          .filter((a) => a.startTime)
          .map((a) => ({
            id: a.id,
            title: a.title,
            startTime: a.startTime!.toISOString(),
            kind: "activity" as const,
          })),
      ].sort((a, b) => a.startTime.localeCompare(b.startTime))
    : [];

  const upcomingTasks: UpcomingTask[] = upcomingTaskRows.map((t) => ({
    id: t.id,
    title: t.title,
    priority: t.priority,
    date: dateKey(t.plannerDay.date),
  }));

  const upcomingEvents: UpcomingEvent[] = upcomingActivityRows.map((a) => ({
    id: a.id,
    title: a.title,
    date: dateKey(a.plannerDay.date),
    status: a.status,
    location: a.location,
  }));

  let totalAllocated = 0;
  let totalSpent = 0;
  let totalPlanned = 0;
  let activityCount = 0;
  for (const activity of monthlyBudgets) {
    if (!activity.budget) continue;
    activityCount += 1;
    totalAllocated += activity.budget.categories.reduce((sum, c) => sum + Number(c.allocatedAmount), 0);
    totalSpent += activity.budget.expenses
      .filter((e) => e.status === "PAID")
      .reduce((sum, e) => sum + Number(e.amount), 0);
    totalPlanned += activity.budget.expenses
      .filter((e) => e.status === "PLANNED")
      .reduce((sum, e) => sum + Number(e.amount), 0);
  }

  const recentExpenses: RecentExpense[] = recentExpenseRows.map((e) => ({
    id: e.id,
    name: e.name,
    amount: Number(e.amount),
    currency: e.budget.currency,
    date: e.date.toISOString(),
    activityTitle: e.budget.activity.title,
    status: e.status,
  }));

  return {
    upcomingTasks,
    todaySchedule,
    upcomingEvents,
    recentExpenses,
    monthlyBudget: { totalAllocated, totalSpent, totalPlanned, activityCount },
  };
}
