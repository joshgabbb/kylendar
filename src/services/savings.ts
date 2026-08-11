import { prisma } from "@/lib/prisma";
import { snapToUtcMidnight } from "@/utils/date";
import { logAutoEntry } from "@/services/income";

interface CreateGoalInput {
  userId: string;
  name: string;
  targetAmount: number;
  targetDate?: Date | null;
}

export async function createSavingsGoal(input: CreateGoalInput) {
  return prisma.savingsGoal.create({
    data: {
      userId: input.userId,
      name: input.name,
      targetAmount: input.targetAmount,
      targetDate: input.targetDate ? snapToUtcMidnight(input.targetDate) : null,
    },
  });
}

export async function listSavingsGoals(userId: string) {
  return prisma.savingsGoal.findMany({
    where: { userId, isArchived: false },
    orderBy: { createdAt: "asc" },
  });
}

async function assertGoalOwnership(userId: string, goalId: string) {
  const goal = await prisma.savingsGoal.findFirst({ where: { id: goalId, userId } });
  if (!goal) throw new Error("Savings goal not found");
  return goal;
}

export async function deleteSavingsGoal(userId: string, goalId: string) {
  await assertGoalOwnership(userId, goalId);
  return prisma.savingsGoal.delete({ where: { id: goalId } });
}

interface ContributeInput {
  userId: string;
  goalId: string;
  amount: number; // positive = deposit, negative = withdrawal
  date: Date;
  notes?: string | null;
}

/**
 * Adds a contribution (or withdrawal, if amount is negative) and keeps the
 * goal's currentAmount in sync in the same transaction, so the running
 * total can never drift from its own history. Also logs the matching
 * income-ledger entry — a deposit is a DEDUCTION from what's available to
 * spend (it left your pocket into savings), a withdrawal is an INCOME entry
 * (it came back out of savings into what's available).
 */
export async function contributeToGoal(input: ContributeInput) {
  const goal = await assertGoalOwnership(input.userId, input.goalId);

  const [, updated] = await prisma.$transaction([
    prisma.savingsContribution.create({
      data: {
        goalId: input.goalId,
        amount: input.amount,
        date: snapToUtcMidnight(input.date),
        notes: input.notes ?? null,
      },
    }),
    prisma.savingsGoal.update({
      where: { id: input.goalId },
      data: { currentAmount: { increment: input.amount } },
    }),
  ]);

  const isDeposit = input.amount > 0;
  await logAutoEntry(
    input.userId,
    isDeposit ? "DEDUCTION" : "INCOME",
    Math.abs(input.amount),
    isDeposit ? `Savings: ${goal.name}` : `Savings withdrawal: ${goal.name}`,
    input.date,
  );

  return updated;
}
