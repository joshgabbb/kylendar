import { z } from "zod";

export const updateActivitySchema = z.object({
  title: z.string().min(1).max(120).optional(),
  description: z.string().max(2000).nullable().optional(),
  location: z.string().max(200).nullable().optional(),
  startTime: z.string().datetime().nullable().optional(),
  endTime: z.string().datetime().nullable().optional(),
  colorLabel: z.string().nullable().optional(),
  status: z.enum(["PLANNING", "CONFIRMED", "COMPLETED", "CANCELLED"]).optional(),
});

export const createCategorySchema = z.object({
  budgetId: z.string().min(1),
  name: z.string().min(1).max(60),
  allocatedAmount: z.number().min(0),
  type: z.enum(["WANT", "NEED"]).default("NEED"),
});

export const updateCategorySchema = z.object({
  name: z.string().min(1).max(60).optional(),
  allocatedAmount: z.number().min(0).optional(),
  type: z.enum(["WANT", "NEED"]).optional(),
});

export const createExpenseSchema = z.object({
  budgetId: z.string().min(1),
  categoryId: z.string().min(1).nullable().optional(),
  name: z.string().min(1).max(120),
  amount: z.number().min(0.01),
  paidByName: z.string().max(80).nullable().optional(),
  notes: z.string().max(500).nullable().optional(),
  date: z.string().datetime(),
  status: z.enum(["PLANNED", "PAID"]).default("PLANNED"),
  receiptUrl: z.string().url().nullable().optional(),
});

export const updateExpenseSchema = z.object({
  categoryId: z.string().min(1).nullable().optional(),
  name: z.string().min(1).max(120).optional(),
  amount: z.number().min(0.01).optional(),
  paidByName: z.string().max(80).nullable().optional(),
  notes: z.string().max(500).nullable().optional(),
  date: z.string().datetime().optional(),
  status: z.enum(["PLANNED", "PAID"]).optional(),
});

export const addParticipantSchema = z.object({
  activityId: z.string().min(1),
  name: z.string().min(1).max(80),
  email: z.string().email().nullable().optional(),
});
