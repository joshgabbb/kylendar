import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { createIncome, listIncomeForMonth } from "@/services/income";
import { parseDateOnly } from "@/utils/date";

const createSchema = z.object({
  amount: z.number().min(0.01),
  type: z.enum(["INCOME", "DEDUCTION"]).default("INCOME"),
  source: z.string().min(1).max(80),
  notes: z.string().max(300).nullable().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected a plain yyyy-MM-dd date"),
});

export async function GET(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const month = searchParams.get("month");
  if (!month) return NextResponse.json({ error: "month query param is required" }, { status: 400 });

  const rows = await listIncomeForMonth(session.user.id, parseDateOnly(month));
  return NextResponse.json({
    incomes: rows.map((r) => ({
      id: r.id,
      amount: Number(r.amount),
      type: r.type,
      source: r.source,
      notes: r.notes,
      date: r.date.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const income = await createIncome({
    userId: session.user.id,
    amount: parsed.data.amount,
    type: parsed.data.type,
    source: parsed.data.source,
    notes: parsed.data.notes,
    date: parseDateOnly(parsed.data.date),
  });

  return NextResponse.json({ income }, { status: 201 });
}
