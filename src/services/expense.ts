import { prisma } from "@/lib/prisma";
import { logAutoEntry } from "@/services/income";

async function assertBudgetOwnership(userId: string, budgetId: string) {
  const budget = await prisma.budget.findFirst({
    where: { id: budgetId, activity: { plannerDay: { userId } } },
  });
  if (!budget) throw new Error("Budget not found");
}

async function assertExpenseOwnership(userId: string, expenseId: string) {
  const expense = await prisma.expense.findFirst({
    where: { id: expenseId, budget: { activity: { plannerDay: { userId } } } },
  });
  if (!expense) throw new Error("Expense not found");
  return expense;
}

/**
 * An expense that just became Paid only auto-deducts from the income ledger
 * if it looks like *you* paid it — either no payer was specified, or the
 * payer name matches your account name. If a housemate/friend is listed as
 * paidByName, we leave your income alone since it wasn't your money.
 */
async function maybeAutoDeduct(userId: string, expenseName: string, amount: number, paidByName: string | null, date: Date) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
  const paidByMe =
    !paidByName || (user?.name && paidByName.trim().toLowerCase() === user.name.trim().toLowerCase());
  if (!paidByMe) return;

  await logAutoEntry(userId, "DEDUCTION", amount, `Expense: ${expenseName}`, date);
}

interface CreateExpenseInput {
  budgetId: string;
  categoryId?: string | null;
  name: string;
  amount: number;
  paidByName?: string | null;
  notes?: string | null;
  date: Date;
  status: "PLANNED" | "PAID";
  receiptUrl?: string | null;
}

export async function createExpense(userId: string, input: CreateExpenseInput) {
  await assertBudgetOwnership(userId, input.budgetId);

  const expense = await prisma.expense.create({
    data: {
      budgetId: input.budgetId,
      categoryId: input.categoryId ?? null,
      name: input.name,
      amount: input.amount,
      paidByName: input.paidByName ?? null,
      notes: input.notes ?? null,
      date: input.date,
      status: input.status,
      loggedByUserId: userId,
    },
  });

  if (input.receiptUrl) {
    await prisma.attachment.create({
      data: {
        url: input.receiptUrl,
        filename: input.receiptUrl.split("/").pop() ?? "receipt",
        mimeType: "image/*",
        sizeBytes: 0,
        uploadedById: userId,
        expenseId: expense.id,
      },
    });
  }

  if (input.status === "PAID") {
    await maybeAutoDeduct(userId, input.name, input.amount, input.paidByName ?? null, input.date);
  }

  return expense;
}

interface UpdateExpenseInput {
  categoryId?: string | null;
  name?: string;
  amount?: number;
  paidByName?: string | null;
  notes?: string | null;
  date?: Date;
  status?: "PLANNED" | "PAID";
}

export async function updateExpense(userId: string, expenseId: string, input: UpdateExpenseInput) {
  const existing = await assertExpenseOwnership(userId, expenseId);
  const updated = await prisma.expense.update({ where: { id: expenseId }, data: input });

  // Only fire on the PLANNED -> PAID transition, not on every edit while
  // already Paid — otherwise re-saving an already-paid expense would
  // silently double-deduct.
  const justBecamePaid = existing.status !== "PAID" && updated.status === "PAID";
  if (justBecamePaid) {
    await maybeAutoDeduct(
      userId,
      updated.name,
      Number(updated.amount),
      updated.paidByName,
      updated.date,
    );
  }

  return updated;
}

export async function deleteExpense(userId: string, expenseId: string) {
  await assertExpenseOwnership(userId, expenseId);
  return prisma.expense.delete({ where: { id: expenseId } });
}
