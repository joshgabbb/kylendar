import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { updateTaskSchema } from "@/features/planner/schemas";
import { updateTaskTitle, updateTaskPriority, deleteTask, toggleTask } from "@/services/task";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json().catch(() => null);

  if (body?.action === "toggle") {
    try {
      const task = await toggleTask(session.user.id, id);
      return NextResponse.json({ task });
    } catch {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
  }

  const parsed = updateTaskSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  try {
    let task;
    if (parsed.data.title !== undefined) {
      task = await updateTaskTitle(session.user.id, id, parsed.data.title);
    }
    if (parsed.data.priority !== undefined) {
      task = await updateTaskPriority(session.user.id, id, parsed.data.priority);
    }
    return NextResponse.json({ task });
  } catch {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  try {
    await deleteTask(session.user.id, id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }
}
