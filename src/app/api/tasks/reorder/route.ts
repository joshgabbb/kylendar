import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { reorderTasksSchema } from "@/features/planner/schemas";
import { reorderTasks } from "@/services/task";

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = reorderTasksSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  await reorderTasks(session.user.id, parsed.data.orderedIds);
  return NextResponse.json({ ok: true });
}
