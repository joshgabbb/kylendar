import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { createExpenseSchema } from "@/features/budget/schemas";
import { createExpense } from "@/services/expense";

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createExpenseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", issues: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  try {
    const expense = await createExpense(session.user.id, {
      ...parsed.data,
      date: new Date(parsed.data.date),
    });
    return NextResponse.json({ expense }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Budget not found" }, { status: 404 });
  }
}
