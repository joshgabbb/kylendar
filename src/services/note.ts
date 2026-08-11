import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

/** One day currently has one Note record, upserted on every autosave. Model supports multiple, but the UI only surfaces one for now — extending to multiple note blocks later is additive. */
export async function saveNote(userId: string, plannerDayId: string, content: Prisma.InputJsonValue) {
  const existing = await prisma.note.findFirst({ where: { plannerDayId, userId } });

  if (existing) {
    return prisma.note.update({ where: { id: existing.id }, data: { content } });
  }
  return prisma.note.create({ data: { plannerDayId, userId, content } });
}
