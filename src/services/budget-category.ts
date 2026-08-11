import { prisma } from "@/lib/prisma";
import type { SpendingType } from "@prisma/client";

async function assertBudgetOwnership(userId: string, budgetId: string) {
  const budget = await prisma.budget.findFirst({
    where: { id: budgetId, activity: { plannerDay: { userId } } },
  });
  if (!budget) throw new Error("Budget not found");
}

export async function createCategory(
  userId: string,
  budgetId: string,
  name: string,
  allocatedAmount: number,
  type: SpendingType = "NEED",
) {
  await assertBudgetOwnership(userId, budgetId);
  const count = await prisma.budgetCategory.count({ where: { budgetId } });
  return prisma.budgetCategory.create({
    data: { budgetId, name, allocatedAmount, type, sortOrder: count },
  });
}

async function assertCategoryOwnership(userId: string, categoryId: string) {
  const category = await prisma.budgetCategory.findFirst({
    where: { id: categoryId, budget: { activity: { plannerDay: { userId } } } },
  });
  if (!category) throw new Error("Category not found");
}

export async function updateCategory(
  userId: string,
  categoryId: string,
  data: { name?: string; allocatedAmount?: number; type?: SpendingType },
) {
  await assertCategoryOwnership(userId, categoryId);
  return prisma.budgetCategory.update({ where: { id: categoryId }, data });
}

export async function deleteCategory(userId: string, categoryId: string) {
  await assertCategoryOwnership(userId, categoryId);
  // Expenses in this category aren't deleted — they fall back to
  // "Uncategorized" (categoryId set null) rather than silently vanishing,
  // since they still represent real money spent.
  return prisma.budgetCategory.delete({ where: { id: categoryId } });
}
