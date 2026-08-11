export type CalendarViewMode = "month" | "week" | "day" | "agenda";

export interface ScheduleBlockSummary {
  id: string;
  title: string;
  startTime: string; // ISO
  endTime: string | null;
  colorLabel: string | null;
  sortOrder: number;
  isRecurring: boolean;
}

export interface ActivitySummary {
  id: string;
  title: string;
  status: "PLANNING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
  colorLabel: string | null;
  startTime: string | null;
  endTime: string | null;
  location: string | null;
  isRecurring: boolean;
  budget: {
    allocated: number;
    spent: number;
    currency: string;
  } | null;
}

export interface TaskSummary {
  id: string;
  title: string;
  isCompleted: boolean;
  priority: number;
  sortOrder: number;
}

/** One day's worth of data for the month grid — kept light; full detail is loaded when a day is opened. */
export interface CalendarDaySummary {
  date: string; // yyyy-MM-dd
  scheduledMinutes: number;
  budgetAllocated: number;
  budgetSpent: number;
  currency: string;
  activityCount: number;
  taskCount: number;
  taskCompletedCount: number;
  activities: ActivitySummary[];
  scheduleBlocks: ScheduleBlockSummary[];
}

export interface CalendarDayDetail extends CalendarDaySummary {
  plannerDayId: string | null;
  tasks: TaskSummary[];
  note: { id: string; content: unknown } | null;
}
