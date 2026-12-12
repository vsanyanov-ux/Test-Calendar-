import type { Habit, HabitLogs } from '../types/portal';

/**
 * Formats a Date object as YYYY-MM-DD in local time.
 */
export function toISODate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD string into a local Date at midnight.
 */
export function parseISODate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Toggles a habit completion for a specific YYYY-MM-DD date.
 */
export function toggleHabitForDate(
  logs: HabitLogs,
  date: string,
  habitId: string
): HabitLogs {
  const current = logs[date] ?? [];
  const exists = current.includes(habitId);
  const nextForDate = exists
    ? current.filter((id) => id !== habitId)
    : [...current, habitId];

  return {
    ...logs,
    [date]: nextForDate,
  };
}

/**
 * Checks whether a habit is completed on a specific date.
 */
export function isHabitCompletedOnDate(
  logs: HabitLogs,
  date: string,
  habitId: string
): boolean {
  return (logs[date] ?? []).includes(habitId);
}

/**
 * Computes completion summary for a specific date.
 */
export function getDayCompletionStats(
  habits: Habit[],
  logs: HabitLogs,
  date: string
): { completed: number; total: number; percent: number } {
  const total = habits.length;
  if (total === 0) return { completed: 0, total: 0, percent: 0 };

  const completedIds = new Set(logs[date] ?? []);
  const completed = habits.filter((h) => completedIds.has(h.id)).length;
  return {
    completed,
    total,
    percent: Math.round((completed / total) * 100),
  };
}

/**
 * Calculates the consecutive-day streak ending at `endDate` (inclusive) for a habit.
 */
export function getHabitStreak(
  logs: HabitLogs,
  habitId: string,
  endDate: string
): number {
  let streak = 0;
  const cursor = parseISODate(endDate);

  while (true) {
    const key = toISODate(cursor);
    if ((logs[key] ?? []).includes(habitId)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

/**
 * Returns the last N days ending at `endDate` with completion counts.
 */
export function getRecentHistory(
  habits: Habit[],
  logs: HabitLogs,
  endDate: string,
  days: number = 7
): Array<{ date: string; completed: number; total: number }> {
  const result: Array<{ date: string; completed: number; total: number }> = [];
  const start = parseISODate(endDate);
  start.setDate(start.getDate() - (days - 1));

  for (let i = 0; i < days; i += 1) {
    const cursor = new Date(start);
    cursor.setDate(start.getDate() + i);
    const iso = toISODate(cursor);
    const stats = getDayCompletionStats(habits, logs, iso);
    result.push({ date: iso, completed: stats.completed, total: stats.total });
  }

  return result;
}

/**
 * Builds a calendar grid (Monday-first) for the month of `year` and `monthIndex` (0-11).
 */
export function getMonthCalendarCells(
  year: number,
  monthIndex: number
): Array<{ date: string | null; dayNumber: number | null }> {
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  // Convert Sunday=0..Saturday=6 to Monday=0..Sunday=6
  const startOffset = (firstDay.getDay() + 6) % 7;

  const cells: Array<{ date: string | null; dayNumber: number | null }> = [];
  for (let i = 0; i < startOffset; i += 1) {
    cells.push({ date: null, dayNumber: null });
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const d = new Date(year, monthIndex, day);
    cells.push({ date: toISODate(d), dayNumber: day });
  }
  return cells;
}
