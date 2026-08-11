import { z } from "zod";

const recurrenceSchema = z.object({
  frequency: z.enum(["DAILY", "WEEKLY", "MONTHLY", "YEARLY"]),
  interval: z.number().int().min(1).max(52).default(1),
  byWeekday: z.array(z.number().int().min(0).max(6)).default([]),
  endDate: z.string().datetime().optional().nullable(),
  occurrenceCount: z.number().int().min(1).max(104).optional().nullable(),
});

export const quickAddSchema = z.object({
  kind: z.enum(["schedule", "activity"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected a plain yyyy-MM-dd date"),
  title: z.string().min(1, "Title is required").max(120),
  startTime: z.string().datetime().optional(),
  endTime: z.string().datetime().optional().nullable(),
  colorLabel: z.enum(["time", "money"]).optional().nullable(),
  recurrence: recurrenceSchema.optional().nullable(),
});
export type QuickAddInput = z.infer<typeof quickAddSchema>;

export const moveItemSchema = z.object({
  kind: z.enum(["schedule", "activity"]),
  id: z.string().min(1),
  newDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected a plain yyyy-MM-dd date"),
});
export type MoveItemInput = z.infer<typeof moveItemSchema>;
