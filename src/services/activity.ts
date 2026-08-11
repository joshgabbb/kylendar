import { prisma } from "@/lib/prisma";
import { getOrCreatePlannerDay } from "@/services/calendar";

interface QuickCreateActivityInput {
  userId: string;
  date: Date;
  title: string;
  colorLabel?: string | null;
}

/** Quick-add creates the activity with an empty budget shell attached (1:1), ready for categories/expenses to be filled in from the day view (Phase 6). */
export async function quickCreateActivity(input: QuickCreateActivityInput) {
  const day = await getOrCreatePlannerDay(input.userId, input.date);

  return prisma.activity.create({
    data: {
      plannerDayId: day.id,
      title: input.title,
      colorLabel: input.colorLabel ?? "money",
      status: "PLANNING",
      budget: { create: {} },
    },
    include: { budget: true },
  });
}

export async function moveActivityToDay(userId: string, activityId: string, newDate: Date) {
  const activity = await prisma.activity.findFirst({
    where: { id: activityId, plannerDay: { userId } },
  });
  if (!activity) throw new Error("Activity not found");

  const newDay = await getOrCreatePlannerDay(userId, newDate);

  const shiftDate = (d: Date | null) => {
    if (!d) return null;
    const next = new Date(newDate);
    next.setHours(d.getHours(), d.getMinutes(), d.getSeconds(), 0);
    return next;
  };

  return prisma.activity.update({
    where: { id: activityId },
    data: {
      plannerDayId: newDay.id,
      startTime: shiftDate(activity.startTime),
      endTime: shiftDate(activity.endTime),
    },
  });
}

export async function updateActivityStatus(
  userId: string,
  activityId: string,
  status: "PLANNING" | "CONFIRMED" | "COMPLETED" | "CANCELLED",
) {
  const activity = await prisma.activity.findFirst({
    where: { id: activityId, plannerDay: { userId } },
  });
  if (!activity) throw new Error("Activity not found");

  return prisma.activity.update({ where: { id: activityId }, data: { status } });
}

export async function getActivityDetail(userId: string, activityId: string) {
  const activity = await prisma.activity.findFirst({
    where: { id: activityId, plannerDay: { userId } },
    include: {
      plannerDay: true,
      participants: true,
      budget: {
        include: {
          categories: { orderBy: { sortOrder: "asc" } },
          expenses: {
            orderBy: { date: "desc" },
            include: { category: true, paidBy: true, attachments: true },
          },
        },
      },
    },
  });
  if (!activity) throw new Error("Activity not found");
  return activity;
}

interface UpdateActivityInput {
  title?: string;
  description?: string | null;
  location?: string | null;
  startTime?: Date | null;
  endTime?: Date | null;
  colorLabel?: string | null;
  status?: "PLANNING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
}

export async function updateActivity(userId: string, activityId: string, input: UpdateActivityInput) {
  const activity = await prisma.activity.findFirst({ where: { id: activityId, plannerDay: { userId } } });
  if (!activity) throw new Error("Activity not found");
  return prisma.activity.update({ where: { id: activityId }, data: input });
}

export async function deleteActivity(userId: string, activityId: string) {
  const activity = await prisma.activity.findFirst({ where: { id: activityId, plannerDay: { userId } } });
  if (!activity) throw new Error("Activity not found");
  return prisma.activity.delete({ where: { id: activityId } });
}

export async function addParticipant(userId: string, activityId: string, name: string, email?: string | null) {
  const activity = await prisma.activity.findFirst({ where: { id: activityId, plannerDay: { userId } } });
  if (!activity) throw new Error("Activity not found");
  return prisma.participant.create({ data: { activityId, name, email: email ?? null } });
}

export async function removeParticipant(userId: string, participantId: string) {
  const participant = await prisma.participant.findFirst({
    where: { id: participantId, activity: { plannerDay: { userId } } },
  });
  if (!participant) throw new Error("Participant not found");
  return prisma.participant.delete({ where: { id: participantId } });
}
