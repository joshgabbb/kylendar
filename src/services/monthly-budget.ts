import { prisma } from "@/lib/prisma";
import { snapToUtcMidnight } from "@/utils/date";
import { startOfMonth, endOfMonth } from "date-fns";

export interface MonthlyBudgetLimits {
  wantsLimit: number | null;
  needsLimit: number | null;
}

export interface SpendByType {
  wants: number;
  needs: number;
}

export async function getMonthlyBudgetLimits(userId: string, monthStart: Date): Promise<MonthlyBudgetLimits> {
  const row = await prisma.monthlyBudget.findUnique({
    where: { userId_month: { userId, month: snapToUtcMidnight(monthStart) } },
  });
  return {
    wantsLimit: row?.wantsLimit ? Number(row.wantsLimit) : null,
    needsLimit: row?.needsLimit ? Number(row.needsLimit) : null,
  };
}

export async function setMonthlyBudgetLimits(
  userId: string,
  monthStart: Date,
  limits: Partial<MonthlyBudgetLimits>,
) {
  const month = snapToUtcMidnight(monthStart);
  return prisma.monthlyBudget.upsert({
    where: { userId_month: { userId, month } },
    update: limits,
    create: { userId, month, ...limits },
  });
}

/** Actual (PAID) spending for the month, split by category type — this is what the Wants/Needs caps are checked against. */
export async function getMonthlySpendByType(userId: string, monthStart: Date): Promise<SpendByType> {
  const start = snapToUtcMidnight(monthStart);
  const end = snapToUtcMidnight(endOfMonth(startOfMonth(monthStart)));

  const expenses = await prisma.expense.findMany({
    where: {
      status: "PAID",
      date: { gte: start, lte: end },
      budget: { activity: { plannerDay: { userId } } },
    },
    include: { category: true },
  });

  let wants = 0;
  let needs = 0;
  for (const expense of expenses) {
    const amount = Number(expense.amount);
    // Uncategorized expenses (no category, or category deleted) count as
    // Needs by default — treating unclassified spending as discretionary
    // would understate how close someone is to overspending on essentials.
    if (expense.category?.type === "WANT") wants += amount;
    else needs += amount;
  }

  return { wants, needs };
}
