import type { SesiHalaqoh } from "@/features/kehadiran-guru/types/kehadiran-guru.types";

export interface WeekItem {
  weekIndex: number;
  label: string;
  startDate: Date;
  endDate: Date;
}

/**
 * Format a Date into YYYY-MM-DD using local calendar components
 * so early-morning sessions (e.g. Shubuh 04:30 WIB) never shift to the previous UTC day.
 */
export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Clamp a report date range so its effective end date never exceeds today (23:59:59.999).
 */
export function clampEndDateToToday(
  startDate: Date,
  endDate: Date,
  now: Date = new Date()
): {
  effectiveEndDate: Date;
  isClampedToToday: boolean;
  isFutureRange: boolean;
} {
  const start = new Date(
    startDate.getFullYear(),
    startDate.getMonth(),
    startDate.getDate(),
    0,
    0,
    0,
    0
  );
  const end = new Date(
    endDate.getFullYear(),
    endDate.getMonth(),
    endDate.getDate(),
    23,
    59,
    59,
    999
  );
  const todayEnd = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999
  );

  if (start.getTime() > todayEnd.getTime()) {
    return {
      effectiveEndDate: end,
      isClampedToToday: false,
      isFutureRange: true,
    };
  }

  if (end.getTime() > todayEnd.getTime()) {
    return {
      effectiveEndDate: todayEnd,
      isClampedToToday: true,
      isFutureRange: false,
    };
  }

  return {
    effectiveEndDate: end,
    isClampedToToday: false,
    isFutureRange: false,
  };
}

/**
 * Generate Monday-to-Sunday weeks in a given year and month (1-indexed month).
 */
export function getWeeksInMonth(year: number, month: number): WeekItem[] {
  const weeks: WeekItem[] = [];
  const firstDayOfMonth = new Date(year, month - 1, 1, 0, 0, 0, 0);
  const lastDayOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

  const currentStart = new Date(firstDayOfMonth);
  const dayOfWeek = currentStart.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  currentStart.setDate(currentStart.getDate() + diffToMonday);
  currentStart.setHours(0, 0, 0, 0);

  let weekIndex = 1;

  while (currentStart <= lastDayOfMonth) {
    const currentEnd = new Date(currentStart);
    currentEnd.setDate(currentEnd.getDate() + 6);
    currentEnd.setHours(23, 59, 59, 999);

    if (currentEnd >= firstDayOfMonth && currentStart <= lastDayOfMonth) {
      const startFmt = currentStart.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
      });
      const endFmt = currentEnd.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
      });

      weeks.push({
        weekIndex,
        label: `Pekan ${weekIndex} (Senin ${startFmt} – Minggu ${endFmt})`,
        startDate: new Date(currentStart),
        endDate: new Date(currentEnd),
      });
      weekIndex++;
    }

    currentStart.setDate(currentStart.getDate() + 7);
  }

  return weeks;
}

/**
 * ScheduleHelper matches the pesantren real schedule logic from mobile ScheduleHelper.
 *
 * Rules:
 * - Reguler (11 sessions/week):
 *   - Mon - Thu: ['shubuh', 'maghrib'] (2/day)
 *   - Fri: ['maghrib'] (1/day)
 *   - Sat: ['maghrib'] (1/day)
 *   - Sun: ['shubuh'] (1/day)
 *
 * - Takhassus (23 sessions/week):
 *   - Mon - Thu: ['shubuh', 'dhuha', 'siang', 'ashar', 'maghrib'] (5/day)
 *   - Fri: ['shubuh'] (1/day)
 *   - Sat: ['shubuh'] (1/day)
 *   - Sun: ['maghrib'] (1/day)
 */
export class ScheduleHelper {
  private constructor() {}

  /**
   * Return scheduled sessions for a specific date and program type.
   */
  static getScheduledSessionsForDay(
    date: Date,
    programType: "R" | "T" | "reguler" | "takhassus" | string
  ): SesiHalaqoh[] {
    const day = date.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
    const isTakhassus =
      programType === "T" || programType.toLowerCase() === "takhassus";

    if (isTakhassus) {
      if (day >= 1 && day <= 4) {
        return ["shubuh", "dhuha", "siang", "ashar", "maghrib"];
      }
      if (day === 5 || day === 6) {
        return ["shubuh"];
      }
      return ["maghrib"];
    }

    if (day >= 1 && day <= 4) {
      return ["shubuh", "maghrib"];
    }
    if (day === 5 || day === 6) {
      return ["maghrib"];
    }
    return ["shubuh"];
  }

  /**
   * Count total scheduled sessions between start and end date inclusive.
   */
  static getTotalScheduledSessions(
    start: Date,
    end: Date,
    programType: "R" | "T" | "reguler" | "takhassus" | string
  ): number {
    const s = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate(),
      0,
      0,
      0,
      0
    );
    const e = new Date(
      end.getFullYear(),
      end.getMonth(),
      end.getDate(),
      23,
      59,
      59,
      999
    );

    let total = 0;
    const current = new Date(s);

    while (current.getTime() <= e.getTime()) {
      total += this.getScheduledSessionsForDay(current, programType).length;
      current.setDate(current.getDate() + 1);
    }

    return total;
  }
}
