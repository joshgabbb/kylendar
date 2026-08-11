import { z } from "zod";

export const createTaskSchema = z.object({
  plannerDayId: z.string().min(1),
  title: z.string().min(1).max(200),
});

export const updateTaskSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  priority: z.number().int().min(0).max(3).optional(),
});

export const reorderTasksSchema = z.object({
  orderedIds: z.array(z.string().min(1)),
});

export const updateScheduleBlockSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  startTime: z.string().datetime().optional(),
  endTime: z.string().datetime().nullable().optional(),
});

export const reorderScheduleSchema = z.object({
  plannerDayId: z.string().min(1),
  orderedIds: z.array(z.string().min(1)),
});

export const saveNoteSchema = z.object({
  plannerDayId: z.string().min(1),
  content: z.unknown(),
});
