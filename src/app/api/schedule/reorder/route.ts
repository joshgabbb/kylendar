import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { reorderScheduleSchema } from "@/features/planner/schemas";
import { reorderScheduleBlocks } from "@/services/schedule";

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = reorderScheduleSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  try {
    await reorderScheduleBlocks(session.user.id, parsed.data.plannerDayId, parsed.data.orderedIds);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Day not found" }, { status: 404 });
  }
}
