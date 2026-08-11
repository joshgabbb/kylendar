import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { createTaskSchema } from "@/features/planner/schemas";
import { createTask } from "@/services/task";

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createTaskSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const task = await createTask(session.user.id, parsed.data.plannerDayId, parsed.data.title);
  return NextResponse.json({ task }, { status: 201 });
}
