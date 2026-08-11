import { prisma } from "@/lib/prisma";
import { snapToUtcMidnight } from "@/utils/date";
import { startOfMonth, endOfMonth } from "date-fns";
import type { IncomeEntryType } from "@prisma/client";

interface CreateIncomeInput {
  userId: string;
  amount: number;
  type: IncomeEntryType;
  source: string; // the "purpose" — what it's for, whichever direction
  notes?: string | null;
  date: Date;
}

export async function createIncome(input: CreateIncomeInput) {
  return prisma.income.create({
    data: {
      userId: input.userId,
      amount: input.amount,
      type: input.type,
      source: input.source,
      notes: input.notes ?? null,
      date: snapToUtcMidnight(input.date),
    },
  });
}

export async function deleteIncome(userId: string, incomeId: string) {
  const income = await prisma.income.findFirst({ where: { id: incomeId, userId } });
  if (!income) throw new Error("Income not found");
  return prisma.income.delete({ where: { id: incomeId } });
}

export async function listIncomeForMonth(userId: string, monthStart: Date) {
  const start = snapToUtcMidnight(monthStart);
  const end = snapToUtcMidnight(endOfMonth(startOfMonth(monthStart)));
  return prisma.income.findMany({
    where: { userId, date: { gte: start, lte: end } },
    orderBy: { date: "desc" },
  });
}

/** Net cash flow for the month: every INCOME entry minus every DEDUCTION entry (manual or auto-generated). */
export async function getNetIncomeForMonth(userId: string, monthStart: Date): Promise<{ income: number; deductions: number; net: number }> {
  const rows = await listIncomeForMonth(userId, monthStart);
  let income = 0;
  let deductions = 0;
  for (const r of rows) {
    if (r.type === "DEDUCTION") deductions += Number(r.amount);
    else income += Number(r.amount);
  }
  return { income, deductions, net: income - deductions };
}

/**
 * Auto-deduction hook, called from services/expense.ts when an expense
 * flips to PAID, and services/savings.ts when a goal gets a deposit
 * (or an INCOME entry for a withdrawal). Not linked by foreign key back to
 * the source row on purpose — keeping this a plain insert avoids a chain of
 * schema changes across three models for what's fundamentally a log entry.
 * The tradeoff: deleting the original expense/contribution later won't
 * automatically remove this entry, so it can drift if someone deletes the
 * thing that generated it. Worth revisiting if that turns out to matter.
 */
export async function logAutoEntry(
  userId: string,
  type: IncomeEntryType,
  amount: number,
  source: string,
  date: Date,
) {
  return prisma.income.create({
    data: { userId, type, amount, source, date: snapToUtcMidnight(date) },
  });
}
