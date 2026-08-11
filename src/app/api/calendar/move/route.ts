import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { moveItemSchema } from "@/features/calendar/schemas";
import { moveScheduleBlockToDay } from "@/services/schedule";
import { moveActivityToDay } from "@/services/activity";
import { parseDateOnly } from "@/utils/date";

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = moveItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { kind, id, newDate } = parsed.data;
  const userId = session.user.id;
  const targetDate = parseDateOnly(newDate);

  try {
    if (kind === "activity") {
      const activity = await moveActivityToDay(userId, id, targetDate);
      return NextResponse.json({ activity });
    }
    const block = await moveScheduleBlockToDay(userId, id, targetDate);
    return NextResponse.json({ scheduleBlock: block });
  } catch {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }
}
