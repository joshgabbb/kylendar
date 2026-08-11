import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { quickAddSchema } from "@/features/calendar/schemas";
import { createScheduleBlock } from "@/services/schedule";
import { quickCreateActivity } from "@/services/activity";
import { parseDateOnly } from "@/utils/date";

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = quickAddSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", issues: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const input = parsed.data;
  const userId = session.user.id;
  const date = parseDateOnly(input.date);

  if (input.kind === "activity") {
    const activity = await quickCreateActivity({
      userId,
      date,
      title: input.title,
      colorLabel: input.colorLabel,
    });
    return NextResponse.json({ activity }, { status: 201 });
  }

  const startTime = input.startTime ? new Date(input.startTime) : date;
  const block = await createScheduleBlock({
    userId,
    date,
    title: input.title,
    startTime,
    endTime: input.endTime ? new Date(input.endTime) : null,
    colorLabel: input.colorLabel,
    recurrence: input.recurrence
      ? {
          frequency: input.recurrence.frequency,
          interval: input.recurrence.interval,
          byWeekday: input.recurrence.byWeekday,
          startDate: date,
          endDate: input.recurrence.endDate ? new Date(input.recurrence.endDate) : null,
          occurrenceCount: input.recurrence.occurrenceCount ?? null,
        }
      : null,
  });

  return NextResponse.json({ scheduleBlock: block }, { status: 201 });
}
