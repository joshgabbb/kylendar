import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { deleteSavingsGoal } from "@/services/savings";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  try {
    await deleteSavingsGoal(session.user.id, id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Savings goal not found" }, { status: 404 });
  }
}
