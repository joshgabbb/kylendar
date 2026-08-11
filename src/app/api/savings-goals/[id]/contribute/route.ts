import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { contributeToGoal } from "@/services/savings";

const contributeSchema = z.object({
  amount: z.number().refine((n) => n !== 0, "Amount can't be zero"),
  notes: z.string().max(200).nullable().optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = contributeSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  try {
    const goal = await contributeToGoal({
      userId: session.user.id,
      goalId: id,
      amount: parsed.data.amount,
      notes: parsed.data.notes,
      date: new Date(),
    });
    return NextResponse.json({
      goal: {
        id: goal.id,
        currentAmount: Number(goal.currentAmount),
        targetAmount: Number(goal.targetAmount),
      },
    });
  } catch {
    return NextResponse.json({ error: "Savings goal not found" }, { status: 404 });
  }
}
