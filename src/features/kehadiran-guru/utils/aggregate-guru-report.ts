import {
  ScheduleHelper,
  clampEndDateToToday,
  toLocalDateKey,
} from "@/lib/utils/schedule-helper";
import type { Guru } from "@/features/guru/types/guru.types";
import type { Halaqoh } from "@/types/models/halaqoh.types";
import type {
  AbsensiRecord,
  GuruDailyBlock,
  GuruDailyRow,
  GuruProgramRecapRow,
  GuruProgramReportSection,
  GuruReportRangeMode,
  GuruSessionCellDetail,
  KehadiranGuruReportData,
  ProgramFilter,
  SesiHalaqoh,
} from "../types/kehadiran-guru.types";

const SHORT_DAY_NAMES_ID = ["Aha", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export interface BuildGuruReportInput {
  programFilter: ProgramFilter;
  rangeMode: GuruReportRangeMode;
  periodLabel: string;
  startDate: Date;
  endDate: Date;
  guruList: Guru[];
  halaqohList: Halaqoh[];
  absensiRecords: AbsensiRecord[];
  now?: Date;
}

function formatShortDateWithDay(date: Date): string {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yy = String(date.getFullYear()).slice(-2);
  const dayAbbr = SHORT_DAY_NAMES_ID[date.getDay()] ?? "";
  return `${dd}/${mm}/${yy} (${dayAbbr})`;
}

function formatLongDateWithDay(date: Date): string {
  return date.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function enumerateDays(startDate: Date, endDate: Date): Date[] {
  const days: Date[] = [];
  const cursor = new Date(
    startDate.getFullYear(),
    startDate.getMonth(),
    startDate.getDate(),
    0,
    0,
    0,
    0
  );
  const limit = new Date(
    endDate.getFullYear(),
    endDate.getMonth(),
    endDate.getDate(),
    0,
    0,
    0,
    0
  );

  while (cursor.getTime() <= limit.getTime()) {
    days.push(new Date(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

function buildAbsensiLookup(records: AbsensiRecord[]): {
  byHalaqohSlot: Map<string, AbsensiRecord>;
  byGuruSlot: Map<string, AbsensiRecord>;
} {
  const byHalaqohSlot = new Map<string, AbsensiRecord>();
  const byGuruSlot = new Map<string, AbsensiRecord>();

  for (const rec of records) {
    const dateKey = toLocalDateKey(rec.tanggal);
    const sesiKey = String(rec.sesi || "").trim().toLowerCase();
    if (!sesiKey) continue;

    if (rec.halaqohId) {
      const hKey = `${rec.halaqohId}__${dateKey}__${sesiKey}`;
      const existing = byHalaqohSlot.get(hKey);
      if (!existing || rec.createdAt.getTime() > existing.createdAt.getTime()) {
        byHalaqohSlot.set(hKey, rec);
      }
    }

    if (rec.guruId) {
      const gKey = `${rec.guruId}__${dateKey}__${sesiKey}`;
      const existing = byGuruSlot.get(gKey);
      if (!existing || rec.createdAt.getTime() > existing.createdAt.getTime()) {
        byGuruSlot.set(gKey, rec);
      }
    }
  }

  return { byHalaqohSlot, byGuruSlot };
}

function resolveSessionCell(
  halaqohId: string,
  guruId: string,
  dateKey: string,
  sesi: SesiHalaqoh,
  lookup: ReturnType<typeof buildAbsensiLookup>
): GuruSessionCellDetail {
  const record =
    lookup.byHalaqohSlot.get(`${halaqohId}__${dateKey}__${sesi}`) ??
    lookup.byGuruSlot.get(`${guruId}__${dateKey}__${sesi}`);

  if (!record) {
    return { sesi, status: "inactive" };
  }

  if (record.isBadal === true) {
    return {
      sesi,
      status: "badal",
      badalGuruNama: record.badalGuruNama || "Guru Badal",
    };
  }

  return { sesi, status: "active" };
}

function buildProgramSection(
  program: "R" | "T",
  days: Date[],
  guruById: Map<string, Guru>,
  halaqohList: Halaqoh[],
  lookup: ReturnType<typeof buildAbsensiLookup>
): GuruProgramReportSection | null {
  // Include only regular teachers (!isBadal) who hold a halaqoh in this program
  const entries = halaqohList
    .filter((h) => h.program === program && guruById.has(h.guruId))
    .map((h) => ({
      halaqoh: h,
      guru: guruById.get(h.guruId)!,
    }))
    .sort(
      (a, b) =>
        a.guru.nama.localeCompare(b.guru.nama) ||
        a.halaqoh.nama.localeCompare(b.halaqoh.nama)
    );

  if (entries.length === 0) {
    return null;
  }

  const recapMap = new Map<string, GuruProgramRecapRow>();
  for (const { guru, halaqoh } of entries) {
    recapMap.set(`${guru.id}__${halaqoh.id}`, {
      guruId: guru.id,
      guruNip: guru.nip,
      guruNama: guru.nama,
      halaqohId: halaqoh.id,
      halaqohNama: halaqoh.nama,
      kelas: halaqoh.kelas,
      maxSessions: 0,
      activeCount: 0,
      badalCount: 0,
      inactiveCount: 0,
      activePercentage: 0,
    });
  }

  let sectionSlots = 0;
  let sectionActive = 0;
  let sectionBadal = 0;
  let sectionInactive = 0;

  const dailyBlocks: GuruDailyBlock[] = days.map((date) => {
    const dateKey = toLocalDateKey(date);
    const scheduledSessions = ScheduleHelper.getScheduledSessionsForDay(
      date,
      program
    );

    let dayActive = 0;
    let dayBadal = 0;
    let dayInactive = 0;

    const rows: GuruDailyRow[] = entries.map(({ guru, halaqoh }) => {
      const sessions: Partial<Record<SesiHalaqoh, GuruSessionCellDetail>> = {};
      const recap = recapMap.get(`${guru.id}__${halaqoh.id}`)!;

      for (const sesi of scheduledSessions) {
        const cell = resolveSessionCell(
          halaqoh.id,
          guru.id,
          dateKey,
          sesi,
          lookup
        );
        sessions[sesi] = cell;
        recap.maxSessions++;
        sectionSlots++;

        if (cell.status === "active") {
          dayActive++;
          sectionActive++;
          recap.activeCount++;
        } else if (cell.status === "badal") {
          dayBadal++;
          sectionBadal++;
          recap.badalCount++;
        } else {
          dayInactive++;
          sectionInactive++;
          recap.inactiveCount++;
        }
      }

      return {
        guruId: guru.id,
        guruNip: guru.nip,
        guruNama: guru.nama,
        halaqohId: halaqoh.id,
        halaqohNama: halaqoh.nama,
        kelas: halaqoh.kelas,
        sessions,
      };
    });

    return {
      dateKey,
      date,
      dateFormatted: formatLongDateWithDay(date),
      dateShort: formatShortDateWithDay(date),
      scheduledSessions,
      rows,
      summary: {
        totalSlots: entries.length * scheduledSessions.length,
        activeCount: dayActive,
        badalCount: dayBadal,
        inactiveCount: dayInactive,
      },
    };
  });

  const recapRows = Array.from(recapMap.values()).map((row) => ({
    ...row,
    activePercentage:
      row.maxSessions > 0
        ? Math.round((row.activeCount / row.maxSessions) * 100)
        : 0,
  }));

  return {
    program,
    programLabel: program === "T" ? "Program Takhassus" : "Program Reguler",
    totalTeachers: entries.length,
    totalScheduledSlots: sectionSlots,
    activeCount: sectionActive,
    badalCount: sectionBadal,
    inactiveCount: sectionInactive,
    activePercentage:
      sectionSlots > 0 ? Math.round((sectionActive / sectionSlots) * 100) : 0,
    recapRows,
    dailyBlocks,
  };
}

/**
 * Pure aggregator for the Guru Attendance PDF Report.
 *
 * Rules applied:
 * - Excludes badal-only accounts (`isBadal === true`) and teachers without halaqoh.
 * - Clamps `endDate` to today (`now`) so future dates are not counted as inactive.
 * - Separates Reguler ("R") and Takhassus ("T") sections and renders per-day scheduled sessions.
 * - Substituted sessions (`isBadal === true`) are marked as "badal" and do NOT count as active/present.
 */
export function buildKehadiranGuruReportData(
  input: BuildGuruReportInput
): KehadiranGuruReportData {
  const {
    programFilter,
    rangeMode,
    periodLabel,
    startDate,
    endDate,
    guruList,
    halaqohList,
    absensiRecords,
    now = new Date(),
  } = input;

  const { effectiveEndDate, isClampedToToday, isFutureRange } =
    clampEndDateToToday(startDate, endDate, now);

  const days = isFutureRange ? [] : enumerateDays(startDate, effectiveEndDate);

  const guruById = new Map<string, Guru>();
  for (const g of guruList) {
    if (!g.isBadal) {
      guruById.set(g.id, g);
    }
  }

  const lookup = buildAbsensiLookup(absensiRecords);
  const targetPrograms: ("R" | "T")[] =
    programFilter === "all" ? ["R", "T"] : [programFilter];

  const sections: GuruProgramReportSection[] = [];
  for (const prog of targetPrograms) {
    const sec = buildProgramSection(prog, days, guruById, halaqohList, lookup);
    if (sec) {
      sections.push(sec);
    }
  }

  const totalScheduledSlots = sections.reduce(
    (sum, s) => sum + s.totalScheduledSlots,
    0
  );
  const activeCount = sections.reduce((sum, s) => sum + s.activeCount, 0);
  const badalCount = sections.reduce((sum, s) => sum + s.badalCount, 0);
  const inactiveCount = sections.reduce((sum, s) => sum + s.inactiveCount, 0);

  const uniqueTeacherIds = new Set<string>();
  for (const sec of sections) {
    for (const row of sec.recapRows) {
      uniqueTeacherIds.add(row.guruId);
    }
  }

  return {
    programFilter,
    rangeMode,
    periodLabel,
    startDate,
    effectiveEndDate,
    isClampedToToday,
    totalDays: days.length,
    totalTeachers: uniqueTeacherIds.size,
    sections,
    overallSummary: {
      totalScheduledSlots,
      activeCount,
      badalCount,
      inactiveCount,
      activePercentage:
        totalScheduledSlots > 0
          ? Math.round((activeCount / totalScheduledSlots) * 100)
          : 0,
    },
    generatedAt: now,
  };
}
