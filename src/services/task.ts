import { prisma } from "@/lib/prisma";

export async function createTask(userId: string, plannerDayId: string, title: string) {
  const count = await prisma.task.count({ where: { plannerDayId, activityId: null } });
  return prisma.task.create({
    data: { plannerDayId, userId, title, sortOrder: count },
  });
}

export async function toggleTask(userId: string, taskId: string) {
  const task = await prisma.task.findFirst({ where: { id: taskId, userId } });
  if (!task) throw new Error("Task not found");
  return prisma.task.update({
    where: { id: taskId },
    data: {
      isCompleted: !task.isCompleted,
      completedAt: !task.isCompleted ? new Date() : null,
    },
  });
}

export async function updateTaskTitle(userId: string, taskId: string, title: string) {
  const task = await prisma.task.findFirst({ where: { id: taskId, userId } });
  if (!task) throw new Error("Task not found");
  return prisma.task.update({ where: { id: taskId }, data: { title } });
}

export async function updateTaskPriority(userId: string, taskId: string, priority: number) {
  const task = await prisma.task.findFirst({ where: { id: taskId, userId } });
  if (!task) throw new Error("Task not found");
  return prisma.task.update({ where: { id: taskId }, data: { priority } });
}

export async function deleteTask(userId: string, taskId: string) {
  const task = await prisma.task.findFirst({ where: { id: taskId, userId } });
  if (!task) throw new Error("Task not found");
  return prisma.task.delete({ where: { id: taskId } });
}

/** Persists a new top-to-bottom order after a drag-and-drop reorder. */
export async function reorderTasks(userId: string, orderedIds: string[]) {
  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.task.updateMany({
        where: { id, userId },
        data: { sortOrder: index },
      }),
    ),
  );
}
