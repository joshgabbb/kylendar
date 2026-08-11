import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { updateActivitySchema } from "@/features/budget/schemas";
import { updateActivity, deleteActivity } from "@/services/activity";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = updateActivitySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  try {
    const activity = await updateActivity(session.user.id, id, {
      ...parsed.data,
      startTime: parsed.data.startTime === undefined ? undefined : parsed.data.startTime ? new Date(parsed.data.startTime) : null,
      endTime: parsed.data.endTime === undefined ? undefined : parsed.data.endTime ? new Date(parsed.data.endTime) : null,
    });
    return NextResponse.json({ activity });
  } catch {
    return NextResponse.json({ error: "Activity not found" }, { status: 404 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  try {
    await deleteActivity(session.user.id, id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Activity not found" }, { status: 404 });
  }
}
