import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { createSavingsGoal, listSavingsGoals } from "@/services/savings";
import { parseDateOnly } from "@/utils/date";

const createSchema = z.object({
  name: z.string().min(1).max(80),
  targetAmount: z.number().min(0.01),
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const goals = await listSavingsGoals(session.user.id);
  return NextResponse.json({
    goals: goals.map((g) => ({
      id: g.id,
      name: g.name,
      targetAmount: Number(g.targetAmount),
      currentAmount: Number(g.currentAmount),
      targetDate: g.targetDate ? g.targetDate.toISOString() : null,
    })),
  });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const goal = await createSavingsGoal({
    userId: session.user.id,
    name: parsed.data.name,
    targetAmount: parsed.data.targetAmount,
    targetDate: parsed.data.targetDate ? parseDateOnly(parsed.data.targetDate) : null,
  });

  return NextResponse.json({ goal }, { status: 201 });
}
