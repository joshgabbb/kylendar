import { format, startOfMonth, endOfWeek, startOfWeek, endOfMonth } from "date-fns";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getDashboardData } from "@/services/dashboard";
import { getCalendarRange } from "@/services/calendar";
import { dateKey } from "@/utils/date";
import { MiniMonthCalendar } from "@/features/dashboard/mini-month-calendar";
import { TodayScheduleCard } from "@/features/dashboard/today-schedule-card";
import { UpcomingTasksCard } from "@/features/dashboard/upcoming-tasks-card";
import { UpcomingEventsCard } from "@/features/dashboard/upcoming-events-card";
import { BudgetSummaryCard } from "@/features/dashboard/budget-summary-card";
import { RecentExpensesCard } from "@/features/dashboard/recent-expenses-card";
import { IncomeCard } from "@/features/dashboard/income-card";
import { SavingsGoalsCard } from "@/features/dashboard/savings-goals-card";

export default async function DashboardPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const now = new Date();
  const monthGridStart = startOfWeek(startOfMonth(now));
  const monthGridEnd = endOfWeek(endOfMonth(now));
  const monthKey = dateKey(startOfMonth(now));
  const monthLabel = format(now, "MMMM yyyy");

  const [dashboardData, monthDays] = await Promise.all([
    getDashboardData(session.user.id, now),
    getCalendarRange(session.user.id, monthGridStart, monthGridEnd),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            {format(now, "EEEE, MMMM d")}
          </p>
          <h1 className="font-display text-3xl">
            Welcome back{session.user.name ? `, ${session.user.name.split(" ")[0]}` : ""}
          </h1>
        </div>
        <Link href="/planned-expenses" className="text-sm text-primary hover:underline">
          View all planned expenses
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <MiniMonthCalendar anchor={now} days={Object.fromEntries(monthDays)} />
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <UpcomingTasksCard tasks={dashboardData.upcomingTasks} />
            <UpcomingEventsCard events={dashboardData.upcomingEvents} />
          </div>
          <SavingsGoalsCard />
        </div>

        <div className="flex flex-col gap-6">
          <BudgetSummaryCard monthLabel={monthLabel} monthKey={monthKey} />
          <IncomeCard monthKey={monthKey} monthLabel={monthLabel} />
          <TodayScheduleCard items={dashboardData.todaySchedule} />
          <RecentExpensesCard expenses={dashboardData.recentExpenses} />
        </div>
      </div>
    </div>
  );
}
