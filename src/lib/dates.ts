import { format, formatDistanceToNowStrict, parseISO, isValid } from "date-fns";

/** Parse a `YYYY-MM-DD` date as a local calendar date (not UTC midnight). */
export function parseDateOnly(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function formatDate(value: string | null | undefined, pattern = "d MMM yyyy"): string {
  if (!value) return "—";
  const date = value.length === 10 ? parseDateOnly(value) : parseISO(value);
  return isValid(date) ? format(date, pattern) : "—";
}

export function formatRelative(value: string | null | undefined): string {
  if (!value) return "—";
  const date = parseISO(value);
  return isValid(date) ? `${formatDistanceToNowStrict(date)} ago` : "—";
}

/**
 * The business day used for "overdue" and "due this week", as YYYY-MM-DD in
 * UTC. Server, browser and Postgres (`current_date`, UTC) therefore agree, and
 * server-rendered HTML always matches the client.
 */
export function todayISO(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** todayISO shifted by whole days. */
export function addDaysISO(days: number, now: Date = new Date()): string {
  return todayISO(new Date(now.getTime() + days * 86_400_000));
}
