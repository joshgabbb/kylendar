import { addDays, addWeeks, addMonths, addYears, isBefore, differenceInCalendarWeeks, startOfWeek } from "date-fns";

export type RecurrenceFrequency = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";

export interface RecurrenceInput {
  frequency: RecurrenceFrequency;
  interval: number;
  byWeekday: number[]; // 0=Sun..6=Sat, only used for WEEKLY
  startDate: Date;
  endDate?: Date | null;
  occurrenceCount?: number | null;
}

const MAX_OCCURRENCES = 104; // ~2 years of weekly, or ~3 months of daily — a sane hard cap

/**
 * Expands a recurrence rule into concrete dates. We materialize real rows
 * per occurrence at creation time (see schema.prisma comment on
 * RecurringRule) rather than computing "virtual" events on every read, so
 * each occurrence can later be edited/completed independently.
 */
export function expandRecurrence(rule: RecurrenceInput): Date[] {
  const dates: Date[] = [];
  const cap = rule.occurrenceCount
    ? Math.min(rule.occurrenceCount, MAX_OCCURRENCES)
    : MAX_OCCURRENCES;

  if (rule.frequency === "WEEKLY" && rule.byWeekday.length > 0) {
    const startWeek = startOfWeek(rule.startDate);
    let cursor = rule.startDate;
    // Walk day by day, keeping only matching weekdays on weeks that fall on
    // the requested interval (every Nth week from the start week).
    for (let i = 0; i < MAX_OCCURRENCES * 7 && dates.length < cap; i++) {
      if (rule.endDate && isBefore(rule.endDate, cursor)) break;

      const weeksFromStart = differenceInCalendarWeeks(cursor, startWeek);
      const onIntervalWeek = weeksFromStart % rule.interval === 0;

      if (onIntervalWeek && rule.byWeekday.includes(cursor.getDay())) {
        dates.push(new Date(cursor));
      }
      cursor = addDays(cursor, 1);
    }
    return dates;
  }

  let cursor = rule.startDate;
  while (dates.length < cap) {
    if (rule.endDate && isBefore(rule.endDate, cursor)) break;
    dates.push(new Date(cursor));

    switch (rule.frequency) {
      case "DAILY":
        cursor = addDays(cursor, rule.interval);
        break;
      case "MONTHLY":
        cursor = addMonths(cursor, rule.interval);
        break;
      case "YEARLY":
        cursor = addYears(cursor, rule.interval);
        break;
      default:
        cursor = addWeeks(cursor, rule.interval);
    }
  }

  return dates;
}
