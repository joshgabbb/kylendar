import { prisma } from "@/lib/prisma";
import { snapToUtcMidnight } from "@/utils/date";
import { expandRecurrence, type RecurrenceInput } from "@/utils/recurrence";
import { getOrCreatePlannerDay } from "@/services/calendar";

interface CreateScheduleBlockInput {
  userId: string;
  date: Date;
  title: string;
  startTime: Date;
  endTime?: Date | null;
  colorLabel?: string | null;
  recurrence?: RecurrenceInput | null;
}

export async function createScheduleBlock(input: CreateScheduleBlockInput) {
  const day = await getOrCreatePlannerDay(input.userId, input.date);
  const lastOrder = await prisma.scheduleBlock.count({ where: { plannerDayId: day.id } });

  if (!input.recurrence) {
    return prisma.scheduleBlock.create({
      data: {
        plannerDayId: day.id,
        title: input.title,
        startTime: input.startTime,
        endTime: input.endTime ?? null,
        colorLabel: input.colorLabel ?? null,
        sortOrder: lastOrder,
      },
    });
  }

  // Recurring: create the rule once, then one materialized ScheduleBlock
  // per occurrence date, each linked back to the same rule.
  const occurrenceDates = expandRecurrence(input.recurrence);
  const rule = await prisma.recurringRule.create({
    data: {
      frequency: input.recurrence.frequency,
      interval: input.recurrence.interval,
      byWeekday: input.recurrence.byWeekday,
      startDate: snapToUtcMidnight(input.recurrence.startDate),
      endDate: input.recurrence.endDate ? snapToUtcMidnight(input.recurrence.endDate) : null,
      occurrenceCount: input.recurrence.occurrenceCount ?? null,
    },
  });

  const hours = input.startTime.getHours();
  const minutes = input.startTime.getMinutes();
  const durationMs = input.endTime ? input.endTime.getTime() - input.startTime.getTime() : null;

  const created = await Promise.all(
    occurrenceDates.map(async (occurrenceDate) => {
      const occurrenceDay = await getOrCreatePlannerDay(input.userId, occurrenceDate);
      const start = new Date(occurrenceDate);
      start.setHours(hours, minutes, 0, 0);
      const end = durationMs !== null ? new Date(start.getTime() + durationMs) : null;

      return prisma.scheduleBlock.create({
        data: {
          plannerDayId: occurrenceDay.id,
          title: input.title,
          startTime: start,
          endTime: end,
          colorLabel: input.colorLabel ?? null,
          recurringRuleId: rule.id,
        },
      });
    }),
  );

  return created[0];
}

export async function moveScheduleBlockToDay(userId: string, blockId: string, newDate: Date) {
  const block = await prisma.scheduleBlock.findFirst({
    where: { id: blockId, plannerDay: { userId } },
  });
  if (!block) throw new Error("Schedule block not found");

  const newDay = await getOrCreatePlannerDay(userId, newDate);

  // Preserve the same time-of-day on the new date.
  const shiftDate = (d: Date) => {
    const next = new Date(newDate);
    next.setHours(d.getHours(), d.getMinutes(), d.getSeconds(), 0);
    return next;
  };

  return prisma.scheduleBlock.update({
    where: { id: blockId },
    data: {
      plannerDayId: newDay.id,
      startTime: shiftDate(block.startTime),
      endTime: block.endTime ? shiftDate(block.endTime) : null,
    },
  });
}

interface UpdateScheduleBlockInput {
  title?: string;
  startTime?: Date;
  endTime?: Date | null;
  colorLabel?: string | null;
}

export async function updateScheduleBlock(userId: string, blockId: string, input: UpdateScheduleBlockInput) {
  const block = await prisma.scheduleBlock.findFirst({ where: { id: blockId, plannerDay: { userId } } });
  if (!block) throw new Error("Schedule block not found");
  return prisma.scheduleBlock.update({ where: { id: blockId }, data: input });
}

export async function deleteScheduleBlock(userId: string, blockId: string) {
  const block = await prisma.scheduleBlock.findFirst({ where: { id: blockId, plannerDay: { userId } } });
  if (!block) throw new Error("Schedule block not found");
  return prisma.scheduleBlock.delete({ where: { id: blockId } });
}

/** Persists a new top-to-bottom order for one day's schedule after drag-reorder. */
export async function reorderScheduleBlocks(userId: string, plannerDayId: string, orderedIds: string[]) {
  const day = await prisma.plannerDay.findFirst({ where: { id: plannerDayId, userId } });
  if (!day) throw new Error("Day not found");

  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.scheduleBlock.updateMany({
        where: { id, plannerDayId },
        data: { sortOrder: index },
      }),
    ),
  );
}
