import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { updateScheduleBlockSchema } from "@/features/planner/schemas";
import { updateScheduleBlock, deleteScheduleBlock } from "@/services/schedule";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = updateScheduleBlockSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  try {
    const block = await updateScheduleBlock(session.user.id, id, {
      title: parsed.data.title,
      startTime: parsed.data.startTime ? new Date(parsed.data.startTime) : undefined,
      endTime: parsed.data.endTime === undefined ? undefined : parsed.data.endTime ? new Date(parsed.data.endTime) : null,
    });
    return NextResponse.json({ scheduleBlock: block });
  } catch {
    return NextResponse.json({ error: "Schedule block not found" }, { status: 404 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  try {
    await deleteScheduleBlock(session.user.id, id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Schedule block not found" }, { status: 404 });
  }
}
