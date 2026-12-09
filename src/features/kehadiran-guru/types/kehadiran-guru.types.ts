// ==================== SESI HALAQOH ====================

export type SesiHalaqoh = "shubuh" | "dhuha" | "siang" | "ashar" | "maghrib";

export const SESI_REGULER: SesiHalaqoh[] = ["shubuh", "maghrib"];
export const SESI_TAKHASSUS: SesiHalaqoh[] = ["shubuh", "dhuha", "siang", "ashar", "maghrib"];

// ==================== ABSENSI RAW DATA ====================

export interface AbsensiRecordEntry {
  santriId: string;
  santriNama?: string;
  status: "Hadir" | "Sakit" | "Izin" | "Alpa";
  keterangan?: string;
}

export interface AbsensiRecord {
  id: string;
  halaqohId: string;
  guruId: string;
  tanggal: Date;
  sesi: SesiHalaqoh;
  createdAt: Date;
  isBadal?: boolean;
  badalGuruId?: string;
  badalGuruNama?: string;
  records?: AbsensiRecordEntry[];
}

// ==================== PER-GURU SESSION STATUS ====================

export interface GuruSessionAttendance {
  guruId: string;
  guruNama: string;
  guruNip: string;
  program: "R" | "T";
  halaqohId: string | null;
  halaqohNama: string | null;
  kelas: string | null;
  isActive: boolean; // Has submitted attendance for the selected session
  status: "active" | "inactive" | "badal" | "no-halaqoh";
  absensiTime: Date | null;
  badalInfo?: {
    badalGuruId: string;
    badalGuruNama: string;
  } | null;
}

// ==================== PROGRAM SUMMARY ====================

export interface ProgramAttendanceSummary {
  program: "R" | "T";
  totalGuru: number;
  totalWithHalaqoh: number;
  activeCount: number;
  badalCount: number;
  inactiveCount: number;
  noHalaqohCount: number;
  activePercentage: number;
}

export interface KehadiranSessionData {
  regulerSummary: ProgramAttendanceSummary;
  takhassusSummary: ProgramAttendanceSummary;
  regulerGuruList: GuruSessionAttendance[];
  takhassusGuruList: GuruSessionAttendance[];
}

// ==================== BADAL HISTORY & STATS ====================

export interface BadalSessionRecord {
  id: string;
  halaqohId: string;
  halaqohNama?: string;
  kelas?: string;
  program?: "R" | "T";
  guruId: string; // Guru asli yang digantikan
  guruNama?: string;
  badalGuruId: string;
  badalGuruNama: string;
  tanggal: Date;
  sesi: SesiHalaqoh;
  createdAt: Date;
  totalSantri: number;
  hadirCount: number;
  sakitCount: number;
  izinCount: number;
  alpaCount: number;
  records?: AbsensiRecordEntry[];
}

export interface BadalTeacherStats {
  badalGuruId: string;
  badalGuruNama: string;
  badalGuruNip?: string;
  program?: "R" | "T";
  profilePicture?: string | null;
  totalBadalSessions: number;
  thisMonthSessions: number;
  lastSessionDate?: Date | null;
  halaqohSubstitutedList: string[];
}

// ==================== FILTERS ====================

export type StatusFilter = "all" | "active" | "badal" | "inactive" | "no-halaqoh";
export type ProgramFilter = "all" | "R" | "T";

// ==================== KEHADIRAN GURU PDF REPORT ====================

export type GuruReportRangeMode = "monthly" | "weekly" | "custom";

export type GuruSessionCellStatus = "active" | "badal" | "inactive";

export interface GuruSessionCellDetail {
  sesi: SesiHalaqoh;
  status: GuruSessionCellStatus;
  badalGuruNama?: string;
}

export interface GuruDailyRow {
  guruId: string;
  guruNip: string;
  guruNama: string;
  halaqohId: string;
  halaqohNama: string;
  kelas: string;
  sessions: Partial<Record<SesiHalaqoh, GuruSessionCellDetail>>;
}

export interface GuruDailyBlock {
  dateKey: string;
  date: Date;
  dateFormatted: string;
  dateShort: string;
  scheduledSessions: SesiHalaqoh[];
  rows: GuruDailyRow[];
  summary: {
    totalSlots: number;
    activeCount: number;
    badalCount: number;
    inactiveCount: number;
  };
}

export interface GuruProgramRecapRow {
  guruId: string;
  guruNip: string;
  guruNama: string;
  halaqohId: string;
  halaqohNama: string;
  kelas: string;
  maxSessions: number;
  activeCount: number;
  badalCount: number;
  inactiveCount: number;
  activePercentage: number;
}

export interface GuruProgramReportSection {
  program: "R" | "T";
  programLabel: string;
  totalTeachers: number;
  totalScheduledSlots: number;
  activeCount: number;
  badalCount: number;
  inactiveCount: number;
  activePercentage: number;
  recapRows: GuruProgramRecapRow[];
  dailyBlocks: GuruDailyBlock[];
}

export interface KehadiranGuruReportData {
  programFilter: ProgramFilter;
  rangeMode: GuruReportRangeMode;
  periodLabel: string;
  startDate: Date;
  effectiveEndDate: Date;
  isClampedToToday: boolean;
  totalDays: number;
  totalTeachers: number;
  sections: GuruProgramReportSection[];
  overallSummary: {
    totalScheduledSlots: number;
    activeCount: number;
    badalCount: number;
    inactiveCount: number;
    activePercentage: number;
  };
  generatedAt: Date;
}

