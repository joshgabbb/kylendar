import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday as dfIsToday,
  format,
} from "date-fns";

/** Normalizes any Date to a UTC-midnight Date representing just the calendar day — matches how PlannerDay.date is stored (@db.Date). Only safe to call with a Date whose local-timezone Y/M/D already matches the intended calendar day (e.g. a fresh `new Date()` on the client, or a date-fns grid date) — never call this on the server with a Date reconstructed from a client-sent timestamp, since the server's timezone (UTC on Vercel) will not match the client's. For that case use parseDateOnly() instead. */
export function toDateOnly(date: Date): Date {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

/** Parses a plain "yyyy-MM-dd" string into a UTC-midnight Date, entirely from its digits — no reliance on any runtime's local timezone. This is the ONLY safe way to turn a client-sent date string into a Date on the server, since the server (Vercel, UTC) and the client (any timezone) are not guaranteed to agree on what "local" means. */
export function parseDateOnly(key: string): Date {
  const parts = key.split("-").map(Number);
  const year = parts[0] ?? NaN;
  const month = parts[1] ?? NaN;
  const day = parts[2] ?? NaN;
  return new Date(Date.UTC(year, month - 1, day));
}

/** Defensive re-normalization for a Date that's already supposed to be UTC midnight (e.g. one that came from parseDateOnly, or straight out of the database). Uses UTC getters, not local ones, so it's safe to call in any server runtime regardless of that runtime's timezone — unlike toDateOnly(), which is only correct when the caller's local timezone is the one that matters. */
export function snapToUtcMidnight(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function dateKey(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

/** 6-week (42 day) grid for a month view, starting on Sunday, including leading/trailing days from adjacent months. */
export function getMonthGridDays(anchor: Date): Date[] {
  const start = startOfWeek(startOfMonth(anchor));
  const end = endOfWeek(endOfMonth(anchor));
  return eachDayOfInterval({ start, end });
}

export function getWeekDays(anchor: Date): Date[] {
  return eachDayOfInterval({ start: startOfWeek(anchor), end: endOfWeek(anchor) });
}

export { isSameMonth, isSameDay, dfIsToday as isToday, format };
