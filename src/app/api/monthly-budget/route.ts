import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { getMonthlyBudgetLimits, setMonthlyBudgetLimits, getMonthlySpendByType } from "@/services/monthly-budget";
import { parseDateOnly } from "@/utils/date";

const setSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected a plain yyyy-MM-dd date"),
  wantsLimit: z.number().min(0).nullable().optional(),
  needsLimit: z.number().min(0).nullable().optional(),
});

export async function GET(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const month = searchParams.get("month");
  if (!month) return NextResponse.json({ error: "month query param is required" }, { status: 400 });

  const monthDate = parseDateOnly(month);
  const [limits, spend] = await Promise.all([
    getMonthlyBudgetLimits(session.user.id, monthDate),
    getMonthlySpendByType(session.user.id, monthDate),
  ]);

  return NextResponse.json({ ...limits, spend });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = setSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const { month, ...limits } = parsed.data;
  const budget = await setMonthlyBudgetLimits(session.user.id, parseDateOnly(month), limits);
  return NextResponse.json({
    wantsLimit: budget.wantsLimit ? Number(budget.wantsLimit) : null,
    needsLimit: budget.needsLimit ? Number(budget.needsLimit) : null,
  });
}
