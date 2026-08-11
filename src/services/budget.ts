import { prisma } from "@/lib/prisma";
import type { SpendingType } from "@prisma/client";

export interface CategoryBreakdown {
  id: string;
  name: string;
  allocatedAmount: number;
  spentAmount: number;
  sortOrder: number;
  type: SpendingType;
}

export interface BudgetSummary {
  budgetId: string;
  currency: string;
  expectedTotal: number;
  actualSpending: number; // sum of PAID expenses only
  plannedSpending: number; // sum of PLANNED (not-yet-paid) expenses, shown separately
  remainingBudget: number; // expectedTotal - actualSpending
  difference: number; // actualSpending - expectedTotal ; positive = over budget
  usagePercent: number; // actualSpending / expectedTotal * 100, uncapped
  isOverBudget: boolean;
  categories: CategoryBreakdown[];
}

export async function getBudgetSummary(userId: string, activityId: string): Promise<BudgetSummary> {
  const activity = await prisma.activity.findFirst({
    where: { id: activityId, plannerDay: { userId } },
    include: {
      budget: {
        include: {
          categories: { orderBy: { sortOrder: "asc" }, include: { expenses: true } },
          expenses: true,
        },
      },
    },
  });

  if (!activity || !activity.budget) throw new Error("Activity or budget not found");

  const { budget } = activity;

  const categories: CategoryBreakdown[] = budget.categories.map((c) => ({
    id: c.id,
    name: c.name,
    allocatedAmount: Number(c.allocatedAmount),
    spentAmount: c.expenses.filter((e) => e.status === "PAID").reduce((sum, e) => sum + Number(e.amount), 0),
    sortOrder: c.sortOrder,
    type: c.type,
  }));

  const expectedTotal = categories.reduce((sum, c) => sum + c.allocatedAmount, 0);
  const actualSpending = budget.expenses
    .filter((e) => e.status === "PAID")
    .reduce((sum, e) => sum + Number(e.amount), 0);
  const plannedSpending = budget.expenses
    .filter((e) => e.status === "PLANNED")
    .reduce((sum, e) => sum + Number(e.amount), 0);

  return {
    budgetId: budget.id,
    currency: budget.currency,
    expectedTotal,
    actualSpending,
    plannedSpending,
    remainingBudget: expectedTotal - actualSpending,
    difference: actualSpending - expectedTotal,
    usagePercent: expectedTotal > 0 ? (actualSpending / expectedTotal) * 100 : 0,
    isOverBudget: actualSpending > expectedTotal && expectedTotal > 0,
    categories,
  };
}
