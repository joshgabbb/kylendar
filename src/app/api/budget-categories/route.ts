import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { createCategorySchema } from "@/features/budget/schemas";
import { createCategory } from "@/services/budget-category";

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createCategorySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  try {
    const category = await createCategory(
      session.user.id,
      parsed.data.budgetId,
      parsed.data.name,
      parsed.data.allocatedAmount,
      parsed.data.type,
    );
    return NextResponse.json({ category }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Budget not found" }, { status: 404 });
  }
}
