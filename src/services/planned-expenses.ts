import { prisma } from "@/lib/prisma";
import { snapToUtcMidnight } from "@/utils/date";
import { startOfMonth, endOfMonth } from "date-fns";

export interface PlannedExpenseRow {
  id: string;
  name: string;
  amount: number;
  currency: string;
  date: string;
  activityId: string;
  activityTitle: string;
  categoryName: string | null;
  type: "WANT" | "NEED";
}

export interface PlannedExpensesResult {
  rows: PlannedExpenseRow[];
  totalWants: number;
  totalNeeds: number;
}

/** Every PLANNED (not yet paid) expense across the whole account — the "what am I committed to spending" view, split by Want/Need so it lines up with the monthly Wants/Needs caps. Pass monthStart to scope to one calendar month; omit for everything, regardless of date. */
export async function getAllPlannedExpenses(userId: string, monthStart?: Date): Promise<PlannedExpensesResult> {
  const dateFilter = monthStart
    ? { date: { gte: snapToUtcMidnight(monthStart), lte: snapToUtcMidnight(endOfMonth(startOfMonth(monthStart))) } }
    : {};

  const expenses = await prisma.expense.findMany({
    where: {
      status: "PLANNED",
      ...dateFilter,
      budget: { activity: { plannerDay: { userId } } },
    },
    include: { category: true, budget: { include: { activity: true } } },
    orderBy: { date: "asc" },
  });

  let totalWants = 0;
  let totalNeeds = 0;

  const rows: PlannedExpenseRow[] = expenses.map((e) => {
    const type = e.category?.type ?? "NEED";
    const amount = Number(e.amount);
    if (type === "WANT") totalWants += amount;
    else totalNeeds += amount;

    return {
      id: e.id,
      name: e.name,
      amount,
      currency: e.budget.currency,
      date: e.date.toISOString(),
      activityId: e.budget.activity.id,
      activityTitle: e.budget.activity.title,
      categoryName: e.category?.name ?? null,
      type,
    };
  });

  return { rows, totalWants, totalNeeds };
}
