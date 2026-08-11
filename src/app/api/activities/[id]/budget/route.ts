import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getBudgetSummary } from "@/services/budget";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  try {
    const summary = await getBudgetSummary(session.user.id, id);
    return NextResponse.json({ summary });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
